import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { Principal, PrincipalRoleAssignment, RoleRef } from '../auth.types';
import { Action, ProjectRoleName, Resource, RoleScope } from '../permissions';
import { deriveAssignmentViews } from '../utils/principal-views';
import { AbilityFactory } from './ability.factory';
import { AccessPolicyService } from './access-policy.service';

const USER = 'user-1';
const PROJECT = 'project-1';

const role = (name: string): RoleRef => ({
  id: `role-${name}`,
  name,
  displayName: null,
  isSystem: true,
});

function principal(assignments: PrincipalRoleAssignment[]): Principal {
  return {
    sessionId: 'session-1',
    activeProjectId: null,
    user: {
      id: USER,
      username: 'owner',
      phone: '+989123456789',
      secondaryPhone: null,
      email: null,
    },
    assignments,
    ...deriveAssignmentViews(assignments),
  };
}

describe('AccessPolicyService queryAuthorizationScope', () => {
  it('includes owner projects and retains their record-level rule', () => {
    const owner: PrincipalRoleAssignment = {
      scope: RoleScope.project,
      projectId: PROJECT,
      role: role(ProjectRoleName.owner),
      permissions: [{ resource: Resource.parcel, action: Action.read }],
    };
    const scope = new AccessPolicyService(
      new AbilityFactory(),
    ).queryAuthorizationScope(
      principal([owner]),
      Action.read,
      Resource.parcel,
    );

    assert.deepEqual(scope.projectIds, [PROJECT]);
    assert.deepEqual(scope.rules, [
      {
        conditions: {
          projectId: { $in: [PROJECT] },
          ownerUserIds: USER,
        },
        inverted: false,
      },
    ]);
  });

  it('returns no project scope when no matching grant exists', () => {
    const assignment: PrincipalRoleAssignment = {
      scope: RoleScope.project,
      projectId: PROJECT,
      role: role('viewer'),
      permissions: [{ resource: Resource.region, action: Action.read }],
    };
    const scope = new AccessPolicyService(
      new AbilityFactory(),
    ).queryAuthorizationScope(
      principal([assignment]),
      Action.read,
      Resource.parcel,
    );

    assert.deepEqual(scope.projectIds, []);
    assert.deepEqual(scope.rules, []);
  });

  it('keeps broad and record-scoped grants separate across projects', () => {
    const manager: PrincipalRoleAssignment = {
      scope: RoleScope.project,
      projectId: 'project-2',
      role: { ...role('manager'), isSystem: false },
      permissions: [{ resource: Resource.parcel, action: Action.read }],
    };
    const owner: PrincipalRoleAssignment = {
      scope: RoleScope.project,
      projectId: PROJECT,
      role: role(ProjectRoleName.owner),
      permissions: [{ resource: Resource.parcel, action: Action.read }],
    };
    const scope = new AccessPolicyService(
      new AbilityFactory(),
    ).queryAuthorizationScope(
      principal([owner, manager]),
      Action.read,
      Resource.parcel,
    );

    assert.deepEqual(scope.projectIds, [PROJECT, 'project-2']);
    assert.equal(scope.rules.length, 2);
    assert.ok(
      scope.rules.some(
        ({ conditions }) =>
          conditions !== undefined && 'ownerUserIds' in conditions,
      ),
    );
    assert.ok(
      scope.rules.some(
        ({ conditions }) =>
          conditions !== undefined && !('ownerUserIds' in conditions),
      ),
    );
  });
});
