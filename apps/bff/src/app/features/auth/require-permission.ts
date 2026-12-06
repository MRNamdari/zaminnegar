import type { Resource, Action } from '@zaminnegar/api/permissions';
import { CurrentUserResponseDto } from '@zaminnegar/api-client';

export function requirePermission(
  user: CurrentUserResponseDto | null,
  resource: Resource,
  action: Action[],
): boolean[];
export function requirePermission(
  user: CurrentUserResponseDto | null,
  resource: Resource,
  action: Action,
): boolean;
export function requirePermission(
  user: CurrentUserResponseDto | null,
  resource: Resource,
  action: Action | Action[],
): boolean | boolean[] {
  if (!user) return false;
  const currentMembership = user.memberships.find(
    (m) => m.projectId === user.activeProjectId,
  );
  if (!currentMembership) return false;
  const { permissions } = currentMembership;

  const allowedActions = new Set(
    permissions.filter((p) => p.resource === resource).map((p) => p.action),
  );

  if (Array.isArray(action)) {
    return action.map((a) => allowedActions.has(a));
  } else {
    return allowedActions.has(action);
  }
}
