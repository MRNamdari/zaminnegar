import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { subject } from '@casl/ability';
import type { Principal, PrincipalRoleAssignment, RoleRef } from '../auth.types';
import { Action, ProjectRoleName, Resource, RoleScope } from '../permissions';
import { deriveAssignmentViews } from '../utils/principal-views';
import { AbilityFactory } from './ability.factory';

const USER = 'user-1';
const P1 = 'project-1';
const P2 = 'project-2';

const role = (name: string, isSystem = true): RoleRef => ({
  id: `role-${name}`,
  name,
  displayName: null,
  isSystem,
});

function principal(assignments: PrincipalRoleAssignment[]): Principal {
  return {
    sessionId: 's',
    activeProjectId: null,
    user: { id: USER, username: 'u', phone: '+989123456789', secondaryPhone: null, email: null },
    assignments,
    ...deriveAssignmentViews(assignments),
  };
}

const ownerAssignment = (projectId: string): PrincipalRoleAssignment => ({
  scope: RoleScope.project,
  projectId,
  role: role(ProjectRoleName.owner),
  permissions: [
    { resource: Resource.parcel, action: Action.read },
    { resource: Resource.ownership, action: Action.read },
    { resource: Resource.document, action: Action.create },
    { resource: Resource.document, action: Action.read },
    { resource: Resource.document, action: Action.update },
    { resource: Resource.document, action: Action.delete },
    { resource: Resource.owner, action: Action.delete }, // not part of the owner contract: must grant nothing
  ],
});

const can = (p: Principal, action: Action, resource: Resource, attrs: Record<string, unknown>) =>
  new AbilityFactory().build(p).can(action, subject(resource, { ...attrs }));

describe('AbilityFactory owner role', () => {
  const p = principal([ownerAssignment(P1)]);

  it('reads only parcels and ownerships the holder owns, in the project of the role', () => {
    assert.ok(can(p, Action.read, Resource.parcel, { projectId: P1, ownerUserIds: [USER, 'x'] }));
    assert.ok(!can(p, Action.read, Resource.parcel, { projectId: P1, ownerUserIds: ['x'] }));
    assert.ok(!can(p, Action.read, Resource.parcel, { projectId: P2, ownerUserIds: [USER] }));
    assert.ok(can(p, Action.read, Resource.ownership, { projectId: P1, ownerUserId: USER }));
    assert.ok(!can(p, Action.read, Resource.ownership, { projectId: P1, ownerUserId: 'x' }));
  });

  it('cannot write parcels or ownerships', () => {
    assert.ok(!can(p, Action.update, Resource.parcel, { projectId: P1, ownerUserIds: [USER] }));
    assert.ok(!can(p, Action.update, Resource.ownership, { projectId: P1, ownerUserId: USER }));
  });

  it('handles own documents freely until they are approved, then only reads them', () => {
    const draft = { projectId: P1, ownerUserId: USER, status: 'draft' };
    const approved = { ...draft, status: 'approved' };
    for (const action of [Action.create, Action.read, Action.update, Action.delete])
      assert.ok(can(p, action, Resource.document, draft), action);
    assert.ok(can(p, Action.read, Resource.document, approved));
    for (const action of [Action.create, Action.update, Action.delete])
      assert.ok(!can(p, action, Resource.document, approved), action);
    assert.ok(!can(p, Action.read, Resource.document, { ...draft, ownerUserId: 'x' }));
  });

  it('grants nothing for permissions outside the owner contract', () => {
    assert.ok(!can(p, Action.delete, Resource.owner, { projectId: P1, userId: USER }));
  });
});

describe('AbilityFactory other roles', () => {
  it('keeps project roles pinned to their project and system roles global', () => {
    const p = principal([
      { scope: RoleScope.project, projectId: P1, role: role('manager'), permissions: [{ resource: Resource.parcel, action: Action.read }] },
      { scope: RoleScope.system, projectId: null, role: role('system_auditor'), permissions: [{ resource: Resource.user, action: Action.read }] },
    ]);
    assert.ok(can(p, Action.read, Resource.parcel, { projectId: P1 }));
    assert.ok(!can(p, Action.read, Resource.parcel, { projectId: P2 }));
    assert.ok(can(p, Action.read, Resource.user, { id: 'anyone' }));
  });

  it('derives the convenience views from the assignments', () => {
    const views = deriveAssignmentViews([
      { scope: RoleScope.project, projectId: P1, role: role('manager'), permissions: [] },
      { scope: RoleScope.system, projectId: null, role: role('user'), permissions: [{ resource: Resource.project, action: Action.create }] },
    ]);
    assert.equal(views.systemRole?.name, 'user');
    assert.equal(views.systemPermissions.length, 1);
    assert.equal(views.memberships.get(P1)?.role.name, 'manager');
  });
});
