import type { FastifyRequest } from 'fastify';
import type { PermissionRef, RoleScope } from './permissions';
import type { QueryScope } from './access/query-scope';

/** An Iranian mobile number in E.164 form, e.g. `+989123456789`. The only phone format that is stored or compared. */
export type E164Phone = `+989${string}`;

export interface RoleRef {
  readonly id: string;
  readonly name: string;
  readonly displayName: string | null;
  readonly isSystem: boolean;
}

export interface PrincipalMembership {
  readonly role: RoleRef;
  /** Only permissions that may be held at project level; anything else in the database is ignored (fail closed). */
  readonly permissions: readonly PermissionRef[];
}

/**
 * One role the caller holds (a `user_role_assignments` row): either in one project, or on the whole system. At most
 * one assignment exists per project and at most one without a project.
 */
export interface PrincipalRoleAssignment {
  readonly scope: RoleScope;
  /** The project the role is held in; null exactly for the system assignment. */
  readonly projectId: string | null;
  readonly role: RoleRef;
  /** For a project assignment only permissions that may be held at project level; anything else is ignored (fail closed). */
  readonly permissions: readonly PermissionRef[];
}

/**
 * The authenticated caller, rebuilt from the database on every request so that role and assignment changes
 * apply immediately. Everything the authorization layer knows about the caller is in here.
 */
export interface Principal {
  readonly sessionId: string;
  /**
   * The project the user chose to work in (`PUT /auth/session/project`); null until they choose. It only says which
   * project to act in: every action is still authorized against the user's role in that project.
   */
  readonly activeProjectId: string | null;
  /** The caller's owner record in the active project, if one exists. */
  readonly ownerId: string | null;
  readonly user: {
    readonly id: string;
    readonly username: string;
    readonly phone: E164Phone;
    readonly secondaryPhone: E164Phone | null;
    readonly email: string | null;
  };
  /**
   * Every role the caller holds, the source of truth for authorization. The three fields below are views of it,
   * derived once when the principal is built (see `deriveAssignmentViews`).
   */
  readonly assignments: readonly PrincipalRoleAssignment[];
  /** The role of the system assignment, if any. */
  readonly systemRole: RoleRef | null;
  /** Granted on every project. */
  readonly systemPermissions: readonly PermissionRef[];
  /** projectId -> the caller's role there. Assignments never mix: nothing here applies outside its own project. */
  readonly memberships: ReadonlyMap<string, PrincipalMembership>;
}

/**
 * Fastify types `params`, `query` and `body` as `unknown` unless told otherwise. The guards validate every value they
 * read from them, so they are typed as loosely as Express typed them.
 */
export interface AuthenticatedRequest
  extends FastifyRequest<{
    Params: Record<string, string | undefined>;
    Querystring: Record<string, unknown>;
    Body: unknown;
  }> {
  principal?: Principal;
  /**
   * Set by the permissions guard on list routes and on routes that list the children of a record: which records of
   * the route's resource the caller may reach (projects and own/others/any), ready to be applied to a query.
   */
  queryScope?: QueryScope;
}

/**
 * Attributes of a resource instance that authorization rules are evaluated against: its project (`projectId`, or `id`
 * for a project), `isOwn` (does the record relate to the caller?) and whatever else the resource's access definition
 * declares.
 */
export type ResourceAttributes = Readonly<Record<string, unknown>>;
