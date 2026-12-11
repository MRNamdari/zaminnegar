import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PrivilegeEscalationError } from '../errors/privilege-escalation.error';
import { Action, Resource, Target } from '../permissions';
import { OTHER_USER, P1, P2, USER, perm, principal, projectRole, registry, systemRole } from '../testing/principal.fixture';
import { AbilityFactory } from './ability.factory';
import { AccessPolicyService, projectAttributes } from './access-policy.service';

const policy = () => {
  const reg = registry();
  return new AccessPolicyService(new AbilityFactory(reg), reg);
};

describe('AccessPolicyService.queryScope', () => {
  it('lists the targets and projects the caller holds, merging projects of the same grant', () => {
    const p = principal([
      projectRole(P1, 'a', [perm(Resource.parcel, Action.read, Target.own)]),
      projectRole(P2, 'b', [perm(Resource.parcel, Action.read, Target.own)]),
    ]);
    const scope = policy().queryScope(p, Action.read, Resource.parcel);
    assert.deepEqual(scope.grants, [{ target: Target.own, projectIds: [P1, P2] }]);
    assert.equal(scope.userId, USER);
  });

  it('narrows to the requested projects and drops grants that no longer reach any', () => {
    const p = principal([projectRole(P1, 'a', [perm(Resource.parcel, Action.read, Target.own)])]);
    assert.deepEqual(policy().queryScope(p, Action.read, Resource.parcel, [P2]).grants, []);
    assert.deepEqual(policy().queryScope(p, Action.read, Resource.parcel, [P1]).grants, [{ target: Target.own, projectIds: [P1] }]);
  });

  it('gives a system grant every project, or just the requested ones', () => {
    const p = principal([systemRole('s', [perm(Resource.parcel, Action.read, Target.any)])]);
    assert.deepEqual(policy().queryScope(p, Action.read, Resource.parcel).grants, [{ target: Target.any, projectIds: null }]);
    assert.deepEqual(policy().queryScope(p, Action.read, Resource.parcel, [P1]).grants, [{ target: Target.any, projectIds: [P1] }]);
  });

  it('includes manage grants and ignores other actions and resources', () => {
    const p = principal([projectRole(P1, 'a', [perm(Resource.parcel, Action.manage, Target.others), perm(Resource.parcel, Action.update, Target.own), perm(Resource.region, Action.read, Target.any)])]);
    assert.deepEqual(policy().queryScope(p, Action.read, Resource.parcel).grants, [{ target: Target.others, projectIds: [P1] }]);
  });
});

describe('AccessPolicyService relations', () => {
  const user = principal([systemRole('user', [perm(Resource.user, Action.read, Target.own), perm(Resource.member, Action.read, Target.own)])]);

  it('derives "own" from the attributes for users and members, so existing call sites need no change', () => {
    assert.ok(policy().can(user, Action.read, Resource.user, { id: USER }));
    assert.ok(!policy().can(user, Action.read, Resource.user, { id: OTHER_USER }));
    assert.ok(policy().can(user, Action.read, Resource.member, { projectId: P1, userId: USER }));
    assert.ok(!policy().can(user, Action.read, Resource.member, { projectId: P1, userId: OTHER_USER }));
  });

  it('treats a project the caller holds a role in as their own', () => {
    const p = principal([projectRole(P1, 'a', [perm(Resource.project, Action.read, Target.own)])]);
    assert.ok(policy().can(p, Action.read, Resource.project, { id: P1 }));
  });

  it('treats a record about to be created as belonging to others', () => {
    const own = principal([projectRole(P1, 'a', [perm(Resource.member, Action.invite, Target.own)])]);
    const others = principal([projectRole(P1, 'a', [perm(Resource.member, Action.invite, Target.others)])]);
    assert.ok(!policy().can(own, Action.invite, Resource.member, projectAttributes(Resource.member, P1)));
    assert.ok(policy().can(others, Action.invite, Resource.member, projectAttributes(Resource.member, P1)));
  });

  it('reports whether any grant reaches a project', () => {
    const p = principal([projectRole(P1, 'a', [perm(Resource.parcel, Action.read, Target.own)])]);
    assert.ok(policy().hasGrantIn(p, Action.read, Resource.parcel, P1));
    assert.ok(!policy().hasGrantIn(p, Action.read, Resource.parcel, P2));
    assert.ok(!policy().hasGrantIn(p, Action.update, Resource.parcel, P1));
  });
});

describe('AccessPolicyService creator relation', () => {
  const region = (target: Target, action = Action.update) => principal([projectRole(P1, 'a', [perm(Resource.region, action, target)])]);

  it('relates a record to the user in its `createdById`', () => {
    assert.ok(policy().can(region(Target.own), Action.update, Resource.region, { projectId: P1, createdById: USER }));
    assert.ok(!policy().can(region(Target.own), Action.update, Resource.region, { projectId: P1, createdById: OTHER_USER }));
    assert.ok(policy().can(region(Target.others), Action.update, Resource.region, { projectId: P1, createdById: OTHER_USER }));
    assert.ok(policy().can(region(Target.others), Action.update, Resource.region, { projectId: P1, createdById: null }));
    assert.ok(!policy().can(region(Target.others), Action.update, Resource.region, { projectId: P1, createdById: USER }));
  });

  it('treats a region the caller is about to create as their own, a parcel as someone else\'s', () => {
    assert.ok(policy().newRecordAttributes(Resource.region, P1).isOwn === true);
    assert.ok(policy().newRecordAttributes(Resource.parcel, P1).isOwn === false);
    policy().assertCanCreate(region(Target.own, Action.create), Resource.region, P1);
    assert.throws(() => policy().assertCanCreate(region(Target.others, Action.create), Resource.region, P1));
  });

  it('lets the audit log be read by whoever made the change', () => {
    const own = principal([systemRole('u', [perm(Resource.audit, Action.read, Target.own)])]);
    assert.ok(policy().can(own, Action.read, Resource.audit, { projectId: P1, actorId: USER }));
    assert.ok(!policy().can(own, Action.read, Resource.audit, { projectId: P1, actorId: OTHER_USER }));
  });
});

describe('AccessPolicyService escalation', () => {
  const holder = principal([projectRole(P1, 'm', [perm(Resource.parcel, Action.read, Target.own), perm(Resource.parcel, Action.read, Target.others)])]);

  it('lets a caller grant only what they hold, target by target', () => {
    policy().assertCanGrant(holder, P1, [perm(Resource.parcel, Action.read, Target.own)]);
    assert.throws(() => policy().assertCanGrant(holder, P1, [perm(Resource.parcel, Action.read, Target.any)]), PrivilegeEscalationError);
    assert.throws(() => policy().assertCanGrant(holder, P2, [perm(Resource.parcel, Action.read, Target.own)]), PrivilegeEscalationError);
    const onlyOthers = principal([projectRole(P1, 'm', [perm(Resource.parcel, Action.read, Target.others)])]);
    assert.throws(() => policy().assertCanGrant(onlyOthers, P1, [perm(Resource.parcel, Action.read, Target.own)]), PrivilegeEscalationError);
  });

  it('lets a system `any` cover own and others, and only a system role grant system roles', () => {
    const system = principal([systemRole('s', [perm(Resource.parcel, Action.read, Target.any)])]);
    policy().assertCanGrant(system, P1, [perm(Resource.parcel, Action.read, Target.own), perm(Resource.parcel, Action.read, Target.others)]);
    policy().assertCanGrantSystem(system, [perm(Resource.parcel, Action.read, Target.any)]);
    assert.throws(() => policy().assertCanGrantSystem(holder, [perm(Resource.parcel, Action.read, Target.own)]), PrivilegeEscalationError);
  });
});
