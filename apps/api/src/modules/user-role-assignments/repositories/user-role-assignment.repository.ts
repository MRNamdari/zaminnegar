import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { UserRoleAssignment } from '../entities/user-role-assignment.entity';
import { QueryScopeService, type QueryScope } from '../../auth/access/query-scope';
import { SystemRoleName } from '../../auth/permissions';
import { execute, firstRow, rows } from '../../auth/utils/sql';

/** A project assignment as the member endpoints show it: the user, their contact details and the role held. */
export interface ProjectAssignmentRow {
  projectId: string;
  userId: string;
  username: string;
  phone: string | null;
  email: string | null;
  roleId: string;
  roleName: string;
  roleDisplayName: string | null;
  roleIsSystem: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const PROJECT_ASSIGNMENT_SELECT = `
  SELECT ura.project_id AS "projectId", ura.user_id AS "userId", u.username, u.phone, u.email,
         ura.role_id AS "roleId", r.name AS "roleName", r.display_name AS "roleDisplayName",
         r.is_system AS "roleIsSystem",
         ura.created_at AS "createdAt", ura.updated_at AS "updatedAt"
  FROM user_role_assignments ura
  JOIN users u ON u.id = ura.user_id
  JOIN roles r ON r.id = ura.role_id`;

/**
 * Persistence of `user_role_assignments`. The methods named `...InProject` act on the one role a user holds in a
 * project; the `...System...` ones on the one system role a user may hold.
 */
@Injectable()
export class UserRoleAssignmentRepository {
  constructor(
    @InjectRepository(UserRoleAssignment)
    private readonly repository: Repository<UserRoleAssignment>,
    private readonly scopes: QueryScopeService,
  ) {}

  // ---- project assignments ---------------------------------------------------------------------------------

  /** The assignments of a project that `scope` allows (a member who may read only their own sees one row). */
  listByProject(projectId: string, scope: QueryScope): Promise<ProjectAssignmentRow[]> {
    const query = this.repository
      .createQueryBuilder('ura')
      .innerJoin('users', 'u', 'u.id = ura.user_id')
      .innerJoin('roles', 'r', 'r.id = ura.role_id')
      .select([
        'ura.project_id AS "projectId"',
        'ura.user_id AS "userId"',
        'u.username AS "username"',
        'u.phone AS "phone"',
        'u.email AS "email"',
        'ura.role_id AS "roleId"',
        'r.name AS "roleName"',
        'r.display_name AS "roleDisplayName"',
        'r.is_system AS "roleIsSystem"',
        'ura.created_at AS "createdAt"',
        'ura.updated_at AS "updatedAt"',
      ])
      .where('ura.project_id = :projectId', { projectId })
      .orderBy('u.username');
    return this.scopes.apply(query, scope, 'ura').getRawMany<ProjectAssignmentRow>();
  }

  findInProject(
    projectId: string,
    userId: string,
    manager: EntityManager,
  ): Promise<ProjectAssignmentRow | undefined> {
    return firstRow<ProjectAssignmentRow>(
      manager,
      `${PROJECT_ASSIGNMENT_SELECT} WHERE ura.project_id = $1 AND ura.user_id = $2`,
      [projectId, userId],
    );
  }

  /** Locks every assignment of the project, so owner-count checks and changes cannot interleave. */
  async lockProjectAssignments(
    projectId: string,
    manager: EntityManager,
  ): Promise<void> {
    await rows(
      manager,
      `SELECT user_id FROM user_role_assignments WHERE project_id = $1 ORDER BY user_id FOR UPDATE`,
      [projectId],
    );
  }

  /** Locks the project row against deletion. Returns false when the project does not exist. */
  async lockProject(
    projectId: string,
    manager: EntityManager,
  ): Promise<boolean> {
    return (
      (
        await rows(manager, `SELECT id FROM projects WHERE id = $1 FOR SHARE`, [
          projectId,
        ])
      ).length > 0
    );
  }

  /** Returns false when the user already holds a role in the project. */
  async insertInProject(
    projectId: string,
    userId: string,
    roleId: string,
    manager: EntityManager,
  ): Promise<boolean> {
    const inserted = await rows(
      manager,
      `INSERT INTO user_role_assignments (user_id, project_id, role_id, scope) VALUES ($1, $2, $3, 'project')
       ON CONFLICT (user_id, project_id) WHERE project_id IS NOT NULL DO NOTHING RETURNING id`,
      [userId, projectId, roleId],
    );
    return inserted.length > 0;
  }

  async updateRoleInProject(
    projectId: string,
    userId: string,
    roleId: string,
    manager: EntityManager,
  ): Promise<void> {
    await execute(
      manager,
      `UPDATE user_role_assignments SET role_id = $3, updated_at = now() WHERE project_id = $1 AND user_id = $2`,
      [projectId, userId, roleId],
    );
  }

  async removeFromProject(
    projectId: string,
    userId: string,
    manager: EntityManager,
  ): Promise<boolean> {
    return (
      (await execute(
        manager,
        `DELETE FROM user_role_assignments WHERE project_id = $1 AND user_id = $2`,
        [projectId, userId],
      )) > 0
    );
  }

  /** Removes the user's role in the project only if it is `roleId`. */
  async removeRoleFromProject(
    projectId: string,
    userId: string,
    roleId: string,
    manager: EntityManager,
  ): Promise<boolean> {
    return (
      (await execute(
        manager,
        `DELETE FROM user_role_assignments WHERE project_id = $1 AND user_id = $2 AND role_id = $3`,
        [projectId, userId, roleId],
      )) > 0
    );
  }

  async countWithRoleInProject(
    projectId: string,
    roleId: string,
    manager: EntityManager,
  ): Promise<number> {
    const row = await firstRow<{ count: number }>(
      manager,
      `SELECT count(*)::int AS count FROM user_role_assignments WHERE project_id = $1 AND role_id = $2`,
      [projectId, roleId],
    );
    return row?.count ?? 0;
  }

  async roleInUse(roleId: string, manager: EntityManager): Promise<boolean> {
    return (
      (
        await rows(
          manager,
          `SELECT 1 FROM user_role_assignments WHERE role_id = $1 LIMIT 1`,
          [roleId],
        )
      ).length > 0
    );
  }

  /** Does the user hold a role other than the system role `owner_account`, which every owner account has? */
  async holdsRoleBesidesOwnerAccount(userId: string, manager: EntityManager): Promise<boolean> {
    return (
      (
        await rows(
          manager,
          `SELECT 1 FROM user_role_assignments ura JOIN roles r ON r.id = ura.role_id
           WHERE ura.user_id = $1 AND NOT (ura.project_id IS NULL AND r.name = $2) LIMIT 1`,
          [userId, SystemRoleName.ownerAccount],
        )
      ).length > 0
    );
  }

  // ---- the system assignment -------------------------------------------------------------------------------

  async findSystemRoleId(
    userId: string,
    manager: EntityManager,
  ): Promise<string | null> {
    const row = await firstRow<{ roleId: string }>(
      manager,
      `SELECT role_id AS "roleId" FROM user_role_assignments WHERE user_id = $1 AND project_id IS NULL`,
      [userId],
    );
    return row?.roleId ?? null;
  }

  /** Sets, replaces (`roleId`) or removes (`null`) the user's one system role. */
  async setSystemRole(
    userId: string,
    roleId: string | null,
    manager: EntityManager,
  ): Promise<void> {
    if (roleId === null) {
      await execute(
        manager,
        `DELETE FROM user_role_assignments WHERE user_id = $1 AND project_id IS NULL`,
        [userId],
      );
      return;
    }
    await execute(
      manager,
      `INSERT INTO user_role_assignments (user_id, role_id, scope) VALUES ($1, $2, 'system')
       ON CONFLICT (user_id) WHERE project_id IS NULL DO UPDATE SET role_id = EXCLUDED.role_id, updated_at = now()`,
      [userId, roleId],
    );
  }

  /** Gives the user the system role only if they have none yet. */
  async giveSystemRoleIfNone(
    userId: string,
    roleId: string,
    manager: EntityManager,
  ): Promise<void> {
    await execute(
      manager,
      `INSERT INTO user_role_assignments (user_id, role_id, scope) VALUES ($1, $2, 'system')
       ON CONFLICT (user_id) WHERE project_id IS NULL DO NOTHING`,
      [userId, roleId],
    );
  }
}
