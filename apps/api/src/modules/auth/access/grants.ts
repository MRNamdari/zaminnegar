import type { Principal } from '../auth.types';
import {
  Action,
  RoleScope,
  targetCovers,
  type PermissionRef,
  type Resource,
} from '../permissions';

/**
 * One permission as the caller effectively holds it: where (`projectIds`, null = every project) and on which
 * records (`target`). Both the ability rules and the query scopes are built from the grants of the principal, so a
 * record is visible in a list exactly when it is accessible on its own.
 */
export interface AccessGrant extends PermissionRef {
  readonly projectIds: readonly string[] | null;
}

/** The grants of every role the principal holds; the same permission held in several projects becomes one grant. */
export function grantsOf(principal: Principal): AccessGrant[] {
  const merged = new Map<
    string,
    { permission: PermissionRef; projectIds: Set<string> | null }
  >();
  for (const assignment of principal.assignments) {
    const projectId =
      assignment.scope === RoleScope.system ? null : assignment.projectId;
    if (assignment.scope === RoleScope.project && projectId === null) continue; // malformed: grants nothing
    for (const permission of assignment.permissions) {
      const key = `${permission.resource}:${permission.action}:${permission.target}`;
      const entry = merged.get(key) ?? {
        permission,
        projectIds: new Set<string>(),
      };
      if (projectId === null) entry.projectIds = null;
      else entry.projectIds?.add(projectId);
      merged.set(key, entry);
    }
  }
  return [...merged.values()].map(({ permission, projectIds }) => ({
    ...permission,
    projectIds: projectIds ? [...projectIds] : null,
  }));
}

/** The grants that apply to `action` on `resource`: the action itself and the `manage` wildcard. */
export function grantsFor(
  grants: readonly AccessGrant[],
  action: Action,
  resource: Resource,
): AccessGrant[] {
  return grants.filter(
    (grant) =>
      grant.resource === resource &&
      (grant.action === action || grant.action === Action.manage),
  );
}

/** Does any grant reach `projectId`, whatever its target? */
export function grantsReach(
  grants: readonly AccessGrant[],
  projectId: string,
): boolean {
  return grants.some(
    (grant) => grant.projectIds === null || grant.projectIds.includes(projectId),
  );
}

/**
 * Does the principal hold `permission` in `projectId` (or, with `null`, everywhere)? A grant covers a permission of
 * the same action on the same resource whose target it covers (`any` covers `own` and `others`).
 */
export function holds(
  grants: readonly AccessGrant[],
  permission: PermissionRef,
  projectId: string | null,
): boolean {
  return grantsFor(grants, permission.action, permission.resource).some(
    (grant) =>
      targetCovers(grant.target, permission.target) &&
      (projectId === null
        ? grant.projectIds === null
        : grant.projectIds === null || grant.projectIds.includes(projectId)),
  );
}

