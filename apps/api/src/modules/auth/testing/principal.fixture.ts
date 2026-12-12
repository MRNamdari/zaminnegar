import type { Principal, PrincipalRoleAssignment, RoleRef } from '../auth.types';
import { ResourceAccessRegistry } from '../access/resource-access';
import { documentAccess } from '../access/definitions/document.access';
import { Action, Resource, RoleScope, Target, type PermissionRef } from '../permissions';
import { deriveAssignmentViews } from '../utils/principal-views';
import { blockAccessForTests } from './definitions';

/** Test helpers: principals and a registry with the access definitions of the resources the specs use. */
export const USER = 'user-1';
export const OTHER_USER = 'user-2';
export const P1 = 'project-1';
export const P2 = 'project-2';

export const role = (name: string, isSystem = true): RoleRef => ({
  id: `role-${name}`,
  name,
  displayName: null,
  isSystem,
});

export const perm = (resource: Resource, action: Action, target: Target): PermissionRef => ({ resource, action, target });

export const projectRole = (projectId: string, name: string, permissions: PermissionRef[]): PrincipalRoleAssignment => ({
  scope: RoleScope.project,
  projectId,
  role: role(name),
  permissions,
});

export const systemRole = (name: string, permissions: PermissionRef[]): PrincipalRoleAssignment => ({
  scope: RoleScope.system,
  projectId: null,
  role: role(name),
  permissions,
});

export function principal(assignments: PrincipalRoleAssignment[], id = USER): Principal {
  return {
    sessionId: 'session-1',
    activeProjectId: null,
    ownerId: null,
    user: { id, username: 'u', phone: '+989123456789', secondaryPhone: null, email: null },
    assignments,
    ...deriveAssignmentViews(assignments),
  };
}

export function registry(): ResourceAccessRegistry {
  const registry = new ResourceAccessRegistry();
  registry.register(documentAccess, ...blockAccessForTests);
  return registry;
}
