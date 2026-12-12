import { Inject, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { AUTH_CONFIG, type AuthConfig } from '../auth.config';
import type {
  E164Phone,
  Principal,
  PrincipalRoleAssignment,
  RoleRef,
} from '../auth.types';
import {
  parsePermission,
  RoleScope,
  type PermissionRef,
} from '../permissions';
import { deriveAssignmentViews } from '../utils/principal-views';
import {
  execute,
  firstRow,
  returning,
  rows,
  type Queryable,
} from '../utils/sql';
import { generateToken, hashToken } from '../utils/token';

export interface SessionClientInfo {
  readonly userAgent: string | null;
  readonly ip: string | null;
}

export interface IssuedSession {
  /** The opaque identifier. Goes into the cookie only. */
  readonly token: string;
  readonly idleExpiresAt: Date;
  readonly absoluteExpiresAt: Date;
  /** Lifetime for the cookie: until the absolute deadline. */
  readonly cookieMaxAgeMs: number;
}

interface SessionRow {
  session_id: string;
  user_id: string;
  active_project_id: string | null;
  owner_id: string | null;
  since_used: number;
  username: string;
  phone: E164Phone;
  secondary_phone: E164Phone | null;
  email: string | null;
}
interface PermissionRow {
  resource: string;
  action: string;
  target: string;
}
interface AssignmentRow extends PermissionRow {
  scope: RoleScope;
  project_id: string | null;
  role_id: string;
  role_name: string;
  role_display_name: string | null;
  role_is_system: boolean;
}

/**
 * Database-backed opaque sessions: one row per user, holding only the SHA-256 of the identifier. A session is valid
 * while it is inside both its idle and absolute deadlines and its user is active and phone-verified.
 */
@Injectable()
export class SessionService {
  constructor(
    private readonly dataSource: DataSource,
    @Inject(AUTH_CONFIG) private readonly config: AuthConfig,
  ) {}

  /**
   * Creates the user's session, replacing any previous one in the same statement: the unique `user_id` makes the
   * upsert race-free, and the identifier is always new, so a pre-existing identifier can never be "adopted"
   * (session fixation). Pass the transaction's manager to make it atomic with the surrounding work.
   */
  async issue(
    db: Queryable,
    userId: string,
    client: SessionClientInfo,
    activeProjectId: string | null = null,
  ): Promise<IssuedSession> {
    const { idleTtlSeconds, absoluteTtlSeconds } = this.config.session;
    await execute(
      db,
      `DELETE FROM sessions WHERE absolute_expires_at < now() OR idle_expires_at < now()`,
    );
    const token = generateToken();
    const row = await firstRow<{
      idle_expires_at: Date;
      absolute_expires_at: Date;
    }>(
      db,
      `INSERT INTO sessions (user_id, token_hash, active_project_id, idle_expires_at, absolute_expires_at, user_agent, ip)
       VALUES ($1, $2, $3, now() + make_interval(secs => $4), now() + make_interval(secs => $5), $6, $7)
       ON CONFLICT (user_id) DO UPDATE SET
         id = gen_random_uuid(), token_hash = EXCLUDED.token_hash, previous_token_hash = NULL,
         active_project_id = EXCLUDED.active_project_id,
         rotated_at = now(), last_used_at = now(), created_at = now(),
         idle_expires_at = EXCLUDED.idle_expires_at, absolute_expires_at = EXCLUDED.absolute_expires_at,
         user_agent = EXCLUDED.user_agent, ip = EXCLUDED.ip
       RETURNING idle_expires_at, absolute_expires_at`,
      [
        userId,
        hashToken(token),
        activeProjectId,
        idleTtlSeconds,
        absoluteTtlSeconds,
        client.userAgent?.slice(0, 500) ?? null,
        client.ip,
      ],
    );
    if (!row) throw new Error('Session was not stored');
    return this.toIssued(token, row.idle_expires_at, row.absolute_expires_at);
  }

  /** Resolves a cookie value to the caller and extends the idle deadline when due. */
  async authenticate(token: string): Promise<Principal | null> {
    const { session } = this.config;
    const tokenHash = hashToken(token);
    const row = await firstRow<SessionRow>(
      this.dataSource,
      `SELECT s.id AS session_id, s.user_id, s.active_project_id,
              o.id AS owner_id,
              EXTRACT(EPOCH FROM (now() - s.last_used_at))::float8 AS since_used,
              u.username, u.phone, u.secondary_phone, u.email
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       LEFT JOIN owners o ON o.project_id = s.active_project_id AND o.user_id = s.user_id
       WHERE (s.token_hash = $1
              OR (s.previous_token_hash = $1 AND s.rotated_at > now() - make_interval(secs => $2)))
         AND s.idle_expires_at > now() AND s.absolute_expires_at > now()
         AND u.is_active AND u.phone_verified_at IS NOT NULL`,
      [tokenHash, session.rotationGraceSeconds],
    );
    if (!row) return null;

    // One row per permission of every role the user holds; a role without permissions still yields one row.
    const assignmentRows = await rows<AssignmentRow>(
      this.dataSource,
      `SELECT ura.scope, ura.project_id, r.id AS role_id, r.name AS role_name, r.display_name AS role_display_name,
              r.is_system AS role_is_system, rp.resource, rp.action, rp.target
       FROM user_role_assignments ura
       JOIN roles r ON r.id = ura.role_id AND r.scope = ura.scope
       LEFT JOIN role_permissions rp ON rp.role_id = r.id AND (ura.scope = 'system' OR EXISTS (
         SELECT 1 FROM permissions p WHERE p.resource = rp.resource AND p.action = rp.action AND p.target = rp.target AND p.project_assignable))
       WHERE ura.user_id = $1`,
      [row.user_id],
    );

    const assignments = this.toAssignments(assignmentRows);
    const principal: Principal = {
      sessionId: row.session_id,
      activeProjectId: row.active_project_id,
      ownerId: row.owner_id,
      user: {
        id: row.user_id,
        username: row.username,
        phone: row.phone,
        secondaryPhone: row.secondary_phone,
        email: row.email,
      },
      assignments,
      ...deriveAssignmentViews(assignments),
    };

    if (row.since_used >= session.touchIntervalSeconds)
      await this.touch(row.session_id);
    return principal;
  }

  /**
   * Replaces the identifier and extends the idle deadline (never past the absolute one). With `expectedHash` the
   * update only applies if nobody rotated in between, so concurrent requests cannot fork the session.
   */
  async rotate(
    sessionId: string,
    expectedHash?: string,
  ): Promise<IssuedSession | null> {
    const token = generateToken();
    const [row] = await returning<{
      idle_expires_at: Date;
      absolute_expires_at: Date;
    }>(
      this.dataSource,
      `UPDATE sessions SET
         previous_token_hash = token_hash, token_hash = $2, rotated_at = now(), last_used_at = now(),
         idle_expires_at = LEAST(now() + make_interval(secs => $3), absolute_expires_at)
       WHERE id = $1 AND ($4::text IS NULL OR token_hash = $4)
         AND idle_expires_at > now() AND absolute_expires_at > now()
       RETURNING idle_expires_at, absolute_expires_at`,
      [
        sessionId,
        hashToken(token),
        this.config.session.idleTtlSeconds,
        expectedHash ?? null,
      ],
    );
    return row
      ? this.toIssued(token, row.idle_expires_at, row.absolute_expires_at)
      : null;
  }

  /** Sets the project the session works in. False when the session no longer exists. */
  async setActiveProject(
    db: Queryable,
    sessionId: string,
    projectId: string,
  ): Promise<boolean> {
    return (
      (await execute(
        db,
        `UPDATE sessions SET active_project_id = $2 WHERE id = $1`,
        [sessionId, projectId],
      )) > 0
    );
  }

  revoke(db: Queryable, sessionId: string): Promise<number> {
    return execute(db, `DELETE FROM sessions WHERE id = $1`, [sessionId]);
  }

  /** Security events (password reset, deactivation): ends the user's session, wherever it is in use. */
  revokeAllForUser(db: Queryable, userId: string): Promise<number> {
    return execute(db, `DELETE FROM sessions WHERE user_id = $1`, [userId]);
  }

  private async touch(sessionId: string): Promise<void> {
    await execute(
      this.dataSource,
      `UPDATE sessions SET last_used_at = now(), idle_expires_at = LEAST(now() + make_interval(secs => $2), absolute_expires_at)
       WHERE id = $1`,
      [sessionId, this.config.session.idleTtlSeconds],
    );
  }

  private toIssued(
    token: string,
    idleExpiresAt: Date,
    absoluteExpiresAt: Date,
  ): IssuedSession {
    return {
      token,
      idleExpiresAt,
      absoluteExpiresAt,
      cookieMaxAgeMs: absoluteExpiresAt.getTime() - Date.now(),
    };
  }

  private toPermissions(source: readonly PermissionRow[]): PermissionRef[] {
    const seen = new Set<string>();
    const result: PermissionRef[] = [];
    for (const row of source) {
      const permission = parsePermission(row.resource, row.action, row.target);
      const key = `${row.resource}:${row.action}:${row.target}`;
      if (permission && !seen.has(key)) {
        seen.add(key);
        result.push(permission);
      }
    }
    return result;
  }

  private toAssignments(
    source: readonly AssignmentRow[],
  ): PrincipalRoleAssignment[] {
    const grouped = new Map<
      string,
      {
        scope: RoleScope;
        projectId: string | null;
        role: RoleRef;
        rows: PermissionRow[];
      }
    >();
    for (const row of source) {
      const key = row.project_id ?? 'system';
      const entry = grouped.get(key) ?? {
        scope: row.scope,
        projectId: row.project_id,
        role: {
          id: row.role_id,
          name: row.role_name,
          displayName: row.role_display_name,
          isSystem: row.role_is_system,
        },
        rows: [],
      };
      if (row.resource !== null && row.action !== null && row.target !== null) entry.rows.push(row);
      grouped.set(key, entry);
    }
    return [...grouped.values()].map(({ scope, projectId, role, rows: permissionRows }) => ({
      scope,
      projectId,
      role,
      permissions: this.toPermissions(permissionRows),
    }));
  }
}
