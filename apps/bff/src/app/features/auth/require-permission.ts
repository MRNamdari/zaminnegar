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
  if (!user || !user.activeProjectId) {
    return Array.isArray(action) ? action.map(() => false) : false;
  }
  const currentMembership = user.memberships.find(
    (membership) => membership.projectId === user.activeProjectId,
  );
  const permissions = [
    ...user.systemPermissions,
    ...(currentMembership?.permissions ?? []),
  ];

  const allowedActions = new Set(
    permissions.filter((p) => p.resource === resource).map((p) => p.action),
  );

  return Array.isArray(action)
    ? action.map((item) => allowedActions.has(item))
    : allowedActions.has(action);
}
