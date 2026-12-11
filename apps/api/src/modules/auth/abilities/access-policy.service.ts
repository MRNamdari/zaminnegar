import { subject } from '@casl/ability';
import { permittedFieldsOf } from '@casl/ability/extra';
import { Injectable } from '@nestjs/common';
import { grantsFor, grantsOf, grantsReach, holds, type AccessGrant } from '../access/grants';
import type { QueryScope, ScopeGrant } from '../access/query-scope';
import { ResourceAccessRegistry } from '../access/resource-access';
import type { Principal, ResourceAttributes } from '../auth.types';
import { FieldNotWritableError } from '../errors/field-not-writable.error';
import { PermissionDeniedError } from '../errors/permission-denied.error';
import { PrivilegeEscalationError } from '../errors/privilege-escalation.error';
import { Action, Resource, type PermissionRef } from '../permissions';
import { ProjectNotFoundError } from '../../project/errors/project-not-found.error';
import { AbilityFactory } from './ability.factory';
import { ALL_FIELDS, type AppAbility } from './app-ability';

/**
 * Attributes that pin a record of `resource` to a project (a project is identified by `id`, everything else by
 * `projectId`) and say whether it relates to the caller. Without a record at hand (creating, listing) the relation is
 * `others`: a record that does not exist yet cannot already relate to the caller.
 */
export const projectAttributes = (
  resource: Resource,
  projectId: string,
  isOwn = false,
): ResourceAttributes =>
  resource === Resource.project ? { id: projectId, isOwn } : { projectId, isOwn };

/**
 * Authorization decisions for application code: guards, command and query handlers. All of them go through the one
 * ability of the principal (see `AbilityFactory`), so a rule is written once and evaluated everywhere the same way.
 * Every check fails closed: no matching rule means no.
 */
@Injectable()
export class AccessPolicyService {
  private readonly abilities = new WeakMap<Principal, AppAbility>();
  private readonly grants = new WeakMap<Principal, AccessGrant[]>();

  constructor(
    private readonly factory: AbilityFactory,
    private readonly registry: ResourceAccessRegistry,
  ) {}

  /** The grants of the principal, computed once per principal, i.e. once per request. */
  grantsOf(principal: Principal): readonly AccessGrant[] {
    let grants = this.grants.get(principal);
    if (!grants) {
      grants = grantsOf(principal);
      this.grants.set(principal, grants);
    }
    return grants;
  }

  /** Built once per principal, i.e. once per request. */
  abilityOf(principal: Principal): AppAbility {
    let ability = this.abilities.get(principal);
    if (!ability) {
      ability = this.factory.build(principal);
      this.abilities.set(principal, ability);
    }
    return ability;
  }

  /** May the principal perform `action` on this particular record (described by its attributes)? */
  can(
    principal: Principal,
    action: Action,
    resource: Resource,
    attributes: ResourceAttributes = {},
  ): boolean {
    return this.abilityOf(principal).can(
      action,
      subject(resource, {
        ...this.registry.relate(principal, resource, attributes),
      }),
    );
  }

  /**
   * The attributes of a record that is about to be created in `projectId`, for resources whose new records relate to
   * the caller by definition (a region the caller creates is the caller's own, see `createdRelation`).
   */
  newRecordAttributes(resource: Resource, projectId: string): ResourceAttributes {
    return projectAttributes(
      resource,
      projectId,
      this.registry.get(resource)?.createdRelation === 'own',
    );
  }

  /** May the principal create a record of `resource` in the project? Throws like `assertCan`. */
  assertCanCreate(principal: Principal, resource: Resource, projectId: string): void {
    this.assertCan(principal, Action.create, resource, this.newRecordAttributes(resource, projectId));
  }

  /**
   * A coarse gate for requests about records not loaded yet: the project must be one of the caller's (else it does
   * not exist for them) and a grant of `action` must reach it, whatever the target. Throws like `assertCan`.
   */
  assertGrantIn(principal: Principal, action: Action, resource: Resource, projectId: string): void {
    if (!this.hasGrantIn(principal, action, resource, projectId))
      this.assertCan(principal, action, resource, projectAttributes(resource, projectId));
  }

  /**
   * Does the principal hold `action` on `resource` in this project on any target? A coarse gate: whether the
   * particular record is reachable is decided separately, on its attributes or by a query scope.
   */
  hasGrantIn(
    principal: Principal,
    action: Action,
    resource: Resource,
    projectId: string,
  ): boolean {
    return grantsReach(
      grantsFor(this.grantsOf(principal), action, resource),
      projectId,
    );
  }

  /**
   * Which records of `resource` the principal may `action`, as data for a query. `onlyProjectIds` narrows the grants
   * to those projects (the project of the parent record of a child list, or the one in the query string).
   */
  queryScope(
    principal: Principal,
    action: Action,
    resource: Resource,
    onlyProjectIds: readonly string[] | null = null,
  ): QueryScope {
    const grants: ScopeGrant[] = [];
    for (const grant of grantsFor(this.grantsOf(principal), action, resource)) {
      const projectIds =
        onlyProjectIds === null
          ? grant.projectIds
          : grant.projectIds === null
            ? onlyProjectIds
            : onlyProjectIds.filter((id) => grant.projectIds?.includes(id));
      if (projectIds !== null && projectIds.length === 0) continue;
      grants.push({ target: grant.target, projectIds });
    }
    return { resource, action, userId: principal.user.id, grants };
  }

  /** Is the permission held at system level, i.e. for every project? Conditional (project) grants do not count. */
  canSystem(principal: Principal, action: Action, resource: Resource): boolean {
    return this.abilityOf(principal)
      .rulesFor(action, resource)
      .some((rule) => !rule.inverted && !rule.conditions);
  }

  /**
   * May the principal know the project exists? Members may, and so may holders of a system-level permission to read
   * every project (superadmin, auditor). Merely having some system role (such as the default `user`) does not count.
   */
  isRelatedTo(principal: Principal, projectId: string): boolean {
    return (
      principal.memberships.has(projectId) ||
      this.canSystem(principal, Action.read, Resource.project)
    );
  }

  /**
   * Throws unless allowed. A caller with no relationship to the project gets "project not found" instead of
   * "forbidden", so project and resource ids cannot be probed.
   */
  assertCan(
    principal: Principal,
    action: Action,
    resource: Resource,
    attributes: ResourceAttributes = {},
  ): void {
    if (this.can(principal, action, resource, attributes)) return;
    const projectId = this.projectIdOf(resource, attributes);
    if (projectId && !this.isRelatedTo(principal, projectId))
      throw new ProjectNotFoundError(projectId);
    throw new PermissionDeniedError();
  }

  assertSystem(principal: Principal, action: Action, resource: Resource): void {
    if (!this.canSystem(principal, action, resource))
      throw new PermissionDeniedError();
  }

  /** The fields of this record the principal may use for `action`, or `'all'`. */
  permittedFields(
    principal: Principal,
    action: Action,
    resource: Resource,
    attributes: ResourceAttributes = {},
  ): 'all' | string[] {
    const fields = permittedFieldsOf(
      this.abilityOf(principal),
      action,
      subject(resource, {
        ...this.registry.relate(principal, resource, attributes),
      }),
      {
        fieldsFrom: (rule) => rule.fields ?? [ALL_FIELDS],
      },
    );
    return fields.includes(ALL_FIELDS) ? 'all' : fields;
  }

  /** Attribute-level write check: every property being changed must be one the principal may modify on this record. */
  assertWritable(
    principal: Principal,
    action: Action,
    resource: Resource,
    attributes: ResourceAttributes,
    fields: readonly string[],
  ): void {
    const allowed = this.permittedFields(
      principal,
      action,
      resource,
      attributes,
    );
    if (allowed === 'all') return;
    const denied = fields.filter((field) => !allowed.includes(field));
    if (denied.length > 0) throw new FieldNotWritableError(denied);
  }

  /**
   * No privilege escalation inside a project: the principal may hand out, change or take away only permissions it
   * holds in that project itself. Applied to the role being assigned, to a custom role's old and new permissions,
   * and to the current role of a member being changed.
   */
  assertCanGrant(
    principal: Principal,
    projectId: string,
    permissions: readonly PermissionRef[],
  ): void {
    if (!this.canGrant(principal, projectId, permissions))
      throw new PrivilegeEscalationError();
  }

  /** Does the principal hold every one of `permissions` in the project (a grant of `any` covers `own` and `others`)? */
  canGrant(
    principal: Principal,
    projectId: string,
    permissions: readonly PermissionRef[],
  ): boolean {
    const grants = this.grantsOf(principal);
    return permissions.every((permission) => holds(grants, permission, projectId));
  }

  /** Same rule for system roles: the principal must hold every permission of the role at system level. */
  assertCanGrantSystem(
    principal: Principal,
    permissions: readonly PermissionRef[],
  ): void {
    const grants = this.grantsOf(principal);
    if (!permissions.every((permission) => holds(grants, permission, null)))
      throw new PrivilegeEscalationError();
  }

  private projectIdOf(
    resource: Resource,
    attributes: ResourceAttributes,
  ): string | null {
    const candidate =
      resource === Resource.project ? attributes.id : attributes.projectId;
    return typeof candidate === 'string' ? candidate : null;
  }
}
