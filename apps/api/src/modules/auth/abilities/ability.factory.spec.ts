import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { subject } from '@casl/ability';
import type { Principal } from '../auth.types';
import { Action, ProjectRoleName, Resource, Target } from '../permissions';
import { OTHER_USER, P1, P2, USER, perm, principal, projectRole, registry, systemRole } from '../testing/principal.fixture';
import { AbilityFactory } from './ability.factory';

const can = (p: Principal, action: Action, resource: Resource, attributes: Record<string, unknown>) =>
  new AbilityFactory(registry()).build(p).can(action, subject(resource, { ...attributes }));

describe('AbilityFactory targets', () => {
  const parcelRead = (target: Target) => principal([projectRole(P1, 'r', [perm(Resource.parcel, Action.read, target)])]);

  it('`own` reaches only records that relate to the caller, `others` only the rest, `any` both', () => {
    const mine = { projectId: P1, isOwn: true };
    const theirs = { projectId: P1, isOwn: false };
    assert.ok(can(parcelRead(Target.own), Action.read, Resource.parcel, mine));
    assert.ok(!can(parcelRead(Target.own), Action.read, Resource.parcel, theirs));
    assert.ok(!can(parcelRead(Target.others), Action.read, Resource.parcel, mine));
    assert.ok(can(parcelRead(Target.others), Action.read, Resource.parcel, theirs));
    for (const attributes of [mine, theirs])
      assert.ok(can(principal([systemRole('s', [perm(Resource.parcel, Action.read, Target.any)])]), Action.read, Resource.parcel, attributes));
  });

  it('pins project grants to their project and lets system grants apply everywhere', () => {
    const own = parcelRead(Target.own);
    assert.ok(!can(own, Action.read, Resource.parcel, { projectId: P2, isOwn: true }));
    const system = principal([systemRole('s', [perm(Resource.parcel, Action.read, Target.own)])]);
    assert.ok(can(system, Action.read, Resource.parcel, { projectId: P2, isOwn: true }));
  });

  it('fails closed when the relation of the record is not known', () => {
    for (const target of [Target.own, Target.others])
      assert.ok(!can(parcelRead(target), Action.read, Resource.parcel, { projectId: P1 }));
  });

  it('holding own and others together reaches every record of the project', () => {
    const both = principal([projectRole(P1, 'r', [perm(Resource.parcel, Action.read, Target.own), perm(Resource.parcel, Action.read, Target.others)])]);
    assert.ok(can(both, Action.read, Resource.parcel, { projectId: P1, isOwn: true }));
    assert.ok(can(both, Action.read, Resource.parcel, { projectId: P1, isOwn: false }));
  });

  it('lets the manage wildcard cover every action on the target it names', () => {
    const p = principal([projectRole(P1, 'r', [perm(Resource.region, Action.manage, Target.any)])]);
    assert.ok(can(p, Action.delete, Resource.region, { projectId: P1 }));
    assert.ok(!can(p, Action.delete, Resource.region, { projectId: P2 }));
  });
});

describe('AbilityFactory owner role', () => {
  const ownerRole = projectRole(P1, ProjectRoleName.owner, [
    perm(Resource.parcel, Action.read, Target.own),
    perm(Resource.ownership, Action.read, Target.own),
    perm(Resource.document, Action.create, Target.own),
    perm(Resource.document, Action.read, Target.own),
    perm(Resource.document, Action.update, Target.own),
    perm(Resource.document, Action.delete, Target.own),
  ]);
  const owner = principal([ownerRole]);

  it('reads its own parcels and shares only, and cannot write them', () => {
    assert.ok(can(owner, Action.read, Resource.parcel, { projectId: P1, isOwn: true }));
    assert.ok(!can(owner, Action.read, Resource.parcel, { projectId: P1, isOwn: false }));
    assert.ok(can(owner, Action.read, Resource.ownership, { projectId: P1, isOwn: true }));
    assert.ok(!can(owner, Action.update, Resource.parcel, { projectId: P1, isOwn: true }));
  });

  it('handles its own documents until they are approved, then only reads them', () => {
    const draft = { projectId: P1, isOwn: true, status: 'draft' };
    const approved = { ...draft, status: 'approved' };
    for (const action of [Action.create, Action.read, Action.update, Action.delete])
      assert.ok(can(owner, action, Resource.document, draft), action);
    assert.ok(can(owner, Action.read, Resource.document, approved));
    for (const action of [Action.create, Action.update, Action.delete])
      assert.ok(!can(owner, action, Resource.document, approved), action);
    assert.ok(!can(owner, Action.read, Resource.document, { ...draft, isOwn: false }));
  });
});

describe('AbilityFactory field policy', () => {
  const fieldsOf = (p: Principal, action: Action, resource: Resource, attributes: Record<string, unknown>) =>
    new AbilityFactory(registry()).build(p);

  it('limits the profile fields a user may change on their own account', () => {
    const p = principal([systemRole('user', [perm(Resource.user, Action.update, Target.own)])]);
    const ability = fieldsOf(p, Action.update, Resource.user, {});
    assert.ok(ability.can(Action.update, subject(Resource.user, { id: USER, isOwn: true }), 'email'));
    assert.ok(!ability.can(Action.update, subject(Resource.user, { id: USER, isOwn: true }), 'isActive'));
    assert.ok(!ability.can(Action.update, subject(Resource.user, { id: OTHER_USER, isOwn: false })));
  });
});
