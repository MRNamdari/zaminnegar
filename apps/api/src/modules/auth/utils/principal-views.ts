import type {
  PrincipalMembership,
  PrincipalRoleAssignment,
  RoleRef,
} from '../auth.types';
import type { PermissionRef } from '../permissions';

export interface AssignmentViews {
  readonly systemRole: RoleRef | null;
  readonly systemPermissions: readonly PermissionRef[];
  readonly memberships: ReadonlyMap<string, PrincipalMembership>;
}

/** The convenience views of `Principal` that follow from its assignments: the system role and the per-project roles. */
export function deriveAssignmentViews(
  assignments: readonly PrincipalRoleAssignment[],
): AssignmentViews {
  const system = assignments.find((assignment) => assignment.projectId === null);
  const memberships = new Map<string, PrincipalMembership>();
  for (const assignment of assignments) {
    if (assignment.projectId === null) continue;
    memberships.set(assignment.projectId, {
      role: assignment.role,
      permissions: assignment.permissions,
    });
  }
  return {
    systemRole: system?.role ?? null,
    systemPermissions: system?.permissions ?? [],
    memberships,
  };
}
