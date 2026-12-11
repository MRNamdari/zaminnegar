import { createMongoAbility, type MongoQuery } from '@casl/ability';
import { Injectable } from '@nestjs/common';
import { ResourceAccessRegistry } from '../access/resource-access';
import { grantsOf, type AccessGrant } from '../access/grants';
import type { Principal } from '../auth.types';
import { Resource, RoleScope, Target } from '../permissions';
import {
  PROJECT_FIELD_POLICY,
  SYSTEM_FIELD_POLICY,
  type AppAbility,
  type AppRule,
  type FieldPolicy,
} from './app-ability';

/** Conditions that pin a rule to a set of projects. For a `project` record the project is the record itself. */
export function projectConditions(
  resource: Resource,
  projectIds: readonly string[],
): MongoQuery {
  return resource === Resource.project
    ? { id: { $in: [...projectIds] } }
    : { projectId: { $in: [...projectIds] } };
}

/**
 * The single place that turns a principal into authorization rules, one rule per grant (see `grantsOf`):
 *
 *   project  a grant held in projects is pinned to those projects; a system-level grant applies everywhere
 *   target   `own` matches records with `isOwn: true`, `others` records with `isOwn: false`, `any` both
 *   state    the definition of a resource may narrow `own` grants further (own documents are editable until approved)
 *
 * Nothing here is derived from request input, and there are no built-in rules: what everyone may do with their
 * own account or membership is granted by the stored permissions of the system role `user`.
 */
@Injectable()
export class AbilityFactory {
  constructor(private readonly registry: ResourceAccessRegistry) {}

  build(principal: Principal): AppAbility {
    const systemGrants = new Set(
      principal.assignments
        .filter((assignment) => assignment.scope === RoleScope.system)
        .flatMap((assignment) =>
          assignment.permissions.map(
            (p) => `${p.resource}:${p.action}:${p.target}`,
          ),
        ),
    );
    const rules = grantsOf(principal).map((grant) =>
      this.rule(
        grant,
        grant.projectIds === null &&
          systemGrants.has(`${grant.resource}:${grant.action}:${grant.target}`)
          ? SYSTEM_FIELD_POLICY
          : PROJECT_FIELD_POLICY,
      ),
    );
    return createMongoAbility<AppAbility>(rules);
  }

  private rule(grant: AccessGrant, fieldPolicy: FieldPolicy): AppRule {
    const { resource, action, target, projectIds } = grant;
    const conditions: Record<string, unknown> = {};
    if (projectIds) Object.assign(conditions, projectConditions(resource, projectIds));
    if (target === Target.own) conditions.isOwn = true;
    if (target === Target.others) conditions.isOwn = false;
    if (target === Target.own)
      Object.assign(conditions, this.registry.get(resource)?.ownConditions?.[action]);

    const fields =
      fieldPolicy[`${resource}:${action}:${target}`] ??
      fieldPolicy[`${resource}:${action}`];
    return {
      action,
      subject: resource,
      ...(fields ? { fields: [...fields] } : {}),
      ...(Object.keys(conditions).length > 0 ? { conditions: conditions as MongoQuery } : {}),
    };
  }
}
