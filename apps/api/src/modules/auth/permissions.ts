/**
 * Everything a role can be granted on. The values are also the CASL subject types, so a permission
 * `parcel:update` becomes the rule `can('update', 'parcel', ...)`.
 */
export enum Resource {
  project = 'project',
  boundary = 'boundary',
  region = 'region',
  block = 'block',
  parcel = 'parcel',
  owner = 'owner',
  ownership = 'ownership',
  /** Ownership documents (deeds, IDs, ...) uploaded by owners or staff. */
  document = 'document',
  /** Support requests an owner opens about one of their parcels; staff answer them. */
  ticket = 'ticket',
  member = 'member',
  role = 'role',
  user = 'user',
  /** The log of changes users made to records (`audit_logs`). Read only; `own` = the changes the caller made. */
  audit = 'audit',
}

export enum Action {
  create = 'create',
  read = 'read',
  update = 'update',
  delete = 'delete',
  /** Adds a user to a project. */
  invite = 'invite',
  /** Decisions on a document by a project member (see the `document` resource). */
  review = 'review',
  approve = 'approve',
  reject = 'reject',
  /** CASL's wildcard: every action on the resource, including ones added later. */
  manage = 'manage',
}

export enum RoleScope {
  /** Predefined roles held at most once per user (a `user_role_assignments` row without project); their permissions apply to every project. */
  system = 'system',
  /** Held once per user and project (a `user_role_assignments` row with a project): predefined ones are shared, custom ones belong to exactly one project. */
  project = 'project',
}

/**
 * Which records of a resource a permission reaches, relative to the caller:
 *
 *   own     records that relate to the caller (a parcel they hold a share in, their own account, ...), see the
 *           `ownedBy` rule of the resource in `ResourceAccessDefinition`
 *   others  every record of the project that does not relate to the caller
 *   any     every record, mine or not. Only a system role may hold it; a project role holds `own` and/or `others`.
 *
 * What "own" means is declared per resource (`ResourceAccessDefinition.ownedBy`): shares for parcels, the user of an
 * owner record, the one who created the record for regions, blocks, boundaries and roles, and so on.
 */
export enum Target {
  own = 'own',
  others = 'others',
  any = 'any',
}

/** Does a grant of `held` reach a record that relates to the caller (`own`) or does not (`others`)? */
export const targetCovers = (held: Target, wanted: Target): boolean =>
  held === Target.any || held === wanted;

/** A permission: one action on one resource, on the records of one target. */
export interface PermissionRef {
  readonly resource: Resource;
  readonly action: Action;
  readonly target: Target;
}

const RESOURCE_VALUES: ReadonlySet<string> = new Set(Object.values(Resource));
const ACTION_VALUES: ReadonlySet<string> = new Set(Object.values(Action));
const TARGET_VALUES: ReadonlySet<string> = new Set(Object.values(Target));

export const isResource = (value: string): value is Resource => RESOURCE_VALUES.has(value);
export const isAction = (value: string): value is Action => ACTION_VALUES.has(value);
export const isTarget = (value: string): value is Target => TARGET_VALUES.has(value);

/** Rows that name an unknown resource, action or target are dropped: unknown permissions grant nothing. */
export function parsePermission(resource: string, action: string, target: string): PermissionRef | null {
  return isResource(resource) && isAction(action) && isTarget(target) ? { resource, action, target } : null;
}

export const permissionKey = ({ resource, action, target }: PermissionRef): string => `${resource}:${action}:${target}`;

/** Seeded system roles (see the `AccessControlRework` migration). */
export const SystemRoleName = {
  superadmin: 'superadmin',
  auditor: 'system_auditor',
  /** Given to every account when its phone number is verified. */
  user: 'user',
  /** Given to the accounts made for owner records: the self-service permissions of `user`, without creating projects. */
  ownerAccount: 'owner_account',
} as const;

/** Seeded project roles. Custom roles are created per project and can never reuse these names. */
export const ProjectRoleName = {
  /** Administers one project: everything, including its members, roles and deletion. Given to the creator of a project. */
  projectOwner: 'project-owner',
  /**
   * The owner of land (an `owners` record) in one project. Given automatically to every user that has an owner
   * record there and taken away with the record; reaches only the holder's own records (see `AbilityFactory`).
   */
  owner: 'owner',
  manager: 'manager',
  editor: 'editor',
  viewer: 'viewer',
} as const;
