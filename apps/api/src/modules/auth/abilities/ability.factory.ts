import { createMongoAbility, type MongoQuery } from '@casl/ability';
import { Injectable } from '@nestjs/common';
import type { Principal, PrincipalRoleAssignment } from '../auth.types';
import {
  Action,
  permissionKey,
  ProjectRoleName,
  Resource,
  RoleScope,
  type PermissionRef,
} from '../permissions';
import {
  ownerRecordConditions,
  PROJECT_FIELD_POLICY,
  SYSTEM_FIELD_POLICY,
  USER_PROFILE_FIELDS,
  type AppAbility,
  type AppRule,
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
 * The single place that turns a principal into authorization rules.
 *
 *   system level   unconditional rules: the system assignment applies to every project (and to system-only resources)
 *   project level  every rule is pinned to the projects of the assignments that grant it, so a role held in one
 *                  project says nothing about any other
 *   owner role     the predefined `owner` role is project level too, but each of its rules is narrowed to the
 *                  holder's own records (see `ownerRecordConditions`)
 *   own records    built in, not stored: everyone may read their own account, edit its profile fields (not its
 *                  status or system role), read their own role assignment and leave a project
 *
 * Nothing here is derived from request input.
 */
@Injectable()
export class AbilityFactory {
  build(principal: Principal): AppAbility {
    const rules: AppRule[] = [];
    const userId = principal.user.id;

    // action -> projects where the same permission is held, so each permission becomes one rule
    const byPermission = new Map<
      string,
      { permission: PermissionRef; projectIds: string[] }
    >();
    for (const assignment of principal.assignments) {
      if (assignment.scope === RoleScope.system) {
        for (const permission of assignment.permissions) {
          rules.push(this.rule(permission, null, SYSTEM_FIELD_POLICY));
        }
        continue;
      }
      if (assignment.projectId === null) continue; // a project assignment without a project is malformed: grants nothing

      if (this.isOwnerRole(assignment)) {
        rules.push(...this.ownerRules(assignment, assignment.projectId, userId));
        continue;
      }
      for (const permission of assignment.permissions) {
        const key = permissionKey(permission);
        const entry = byPermission.get(key) ?? { permission, projectIds: [] };
        entry.projectIds.push(assignment.projectId);
        byPermission.set(key, entry);
      }
    }
    for (const { permission, projectIds } of byPermission.values()) {
      rules.push(this.rule(permission, projectIds, PROJECT_FIELD_POLICY));
    }

    rules.push(
      {
        action: Action.read,
        subject: Resource.user,
        conditions: { id: userId },
      },
      {
        action: Action.update,
        subject: Resource.user,
        fields: [...USER_PROFILE_FIELDS],
        conditions: { id: userId },
      },
      { action: Action.read, subject: Resource.member, conditions: { userId } },
      {
        action: Action.delete,
        subject: Resource.member,
        conditions: { userId },
      },
    );

    return createMongoAbility<AppAbility>(rules);
  }

  private isOwnerRole({ role }: PrincipalRoleAssignment): boolean {
    return role.name === ProjectRoleName.owner && role.isSystem;
  }

  /** The rules of the `owner` role in one project: the role's permissions, each narrowed to the holder's own records. */
  private ownerRules(
    assignment: PrincipalRoleAssignment,
    projectId: string,
    userId: string,
  ): AppRule[] {
    return assignment.permissions.flatMap((permission): AppRule[] => {
      const own = ownerRecordConditions(permission, userId);
      if (!own) return [];
      return [
        {
          action: permission.action,
          subject: permission.resource,
          conditions: {
            ...projectConditions(permission.resource, [projectId]),
            ...own,
          },
        },
      ];
    });
  }

  private rule(
    { resource, action }: PermissionRef,
    projectIds: readonly string[] | null,
    fieldPolicy: Readonly<Record<string, readonly string[]>>,
  ): AppRule {
    const fields = fieldPolicy[permissionKey({ resource, action })];
    return {
      action,
      subject: resource,
      ...(fields ? { fields: [...fields] } : {}),
      ...(projectIds
        ? { conditions: projectConditions(resource, projectIds) }
        : {}),
    };
  }
}
