import type { Resource, Action } from '@zaminnegar/api/permissions';
import { CurrentUserResponseDto } from '@zaminnegar/api-client';

export function requirePermission(
  user: CurrentUserResponseDto | null,
  resource: Resource,
  action: Action,
): boolean {
  if (!user) return false
  const currentMembership = user.memberships.find(
    (m) => m.projectId === user.activeProjectId,
  );
  if (!currentMembership) return false;
  for (let permission of currentMembership.permissions) {
    if (permission.resource === resource && permission.action === action)
      return true;
  }
  return false;
}
