import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { subject } from '@casl/ability';
import { DocumentStatus } from '@/common/enums/document-status.enum';
import { AbilityFactory } from '../auth/abilities/ability.factory';
import type { Principal } from '../auth/auth.types';
import { QueryScopeService, type QueryScope } from '../auth/access/query-scope';
import { Action, ProjectRoleName, Resource, Target } from '../auth/permissions';
import { OTHER_USER, P1, P2, USER, perm, principal, projectRole, registry, systemRole } from '../auth/testing/principal.fixture';

const can = (p: Principal, action: Action, attributes: Record<string, unknown>) =>
  new AbilityFactory(registry()).build(p).can(action, subject(Resource.document, { ...attributes }));

const { pending, review, rejected, approved } = DocumentStatus;
const doc = (status: DocumentStatus, isOwn: boolean, projectId = P1) => ({ projectId, isOwn, status });

/** What the migration gives the predefined `owner` role (the owner of land). */
const owner = principal([
  projectRole(P1, ProjectRoleName.owner, [
    perm(Resource.document, Action.create, Target.own),
    perm(Resource.document, Action.read, Target.own),
    perm(Resource.document, Action.update, Target.own),
    perm(Resource.document, Action.delete, Target.own),
  ]),
]);

/** A project member who decides on documents of others (and reads them). */
const reviewer = principal(
  [
    projectRole(P1, 'manager', [
      perm(Resource.document, Action.read, Target.others),
      perm(Resource.document, Action.review, Target.others),
      perm(Resource.document, Action.approve, Target.others),
      perm(Resource.document, Action.reject, Target.others),
    ]),
  ],
  OTHER_USER,
);

describe('documents: what an owner may do', () => {
  it('creates, reads, edits and deletes their own document until it is approved', () => {
    for (const status of [pending, review, rejected]) {
      for (const action of [Action.create, Action.read, Action.update, Action.delete]) {
        assert.ok(can(owner, action, doc(status, true)), `${action} on own ${status}`);
      }
    }
  });

  it('can only read their own approved document', () => {
    assert.ok(can(owner, Action.read, doc(approved, true)));
    assert.ok(!can(owner, Action.update, doc(approved, true)));
    assert.ok(!can(owner, Action.delete, doc(approved, true)));
  });

  it('touches no document that is not their own', () => {
    for (const action of [Action.create, Action.read, Action.update, Action.delete]) {
      assert.ok(!can(owner, action, doc(pending, false)), `${action} on another owner's document`);
    }
  });

  it('cannot decide on documents, not even their own', () => {
    for (const action of [Action.review, Action.approve, Action.reject]) {
      assert.ok(!can(owner, action, doc(pending, true)), `${action} own`);
      assert.ok(!can(owner, action, doc(pending, false)), `${action} others`);
    }
  });
});

describe('documents: what a project member may do', () => {
  it('reviews, approves and rejects the documents of owners', () => {
    for (const action of [Action.review, Action.approve, Action.reject]) {
      for (const status of [pending, review]) assert.ok(can(reviewer, action, doc(status, false)), `${action} ${status}`);
    }
  });

  it('never decides on a document that is their own', () => {
    for (const action of [Action.review, Action.approve, Action.reject]) assert.ok(!can(reviewer, action, doc(pending, true)));
  });

  it('only decides in the project the role was given in', () => {
    for (const action of [Action.review, Action.approve, Action.reject]) assert.ok(!can(reviewer, action, doc(pending, false, P2)));
  });

  it('cannot decide without the grant: a read-only member only reads', () => {
    const viewer = principal([projectRole(P1, 'viewer', [perm(Resource.document, Action.read, Target.others)])], OTHER_USER);
    assert.ok(can(viewer, Action.read, doc(pending, false)));
    for (const action of [Action.review, Action.approve, Action.reject]) assert.ok(!can(viewer, action, doc(pending, false)));
  });

  it('a system `any` grant decides everywhere', () => {
    const admin = principal([systemRole('superadmin', [perm(Resource.document, Action.approve, Target.any)])], OTHER_USER);
    assert.ok(can(admin, Action.approve, doc(pending, false, P2)));
  });
});

describe('documents: which rows a list reaches', () => {
  const scopes = new QueryScopeService(registry());
  const scope = (grants: QueryScope['grants']): QueryScope => ({ resource: Resource.document, action: Action.read, userId: USER, grants });

  it('limits an owner to the documents of their own owner records, in the projects of the grant', () => {
    const { sql } = scopes.condition(scope([{ target: Target.own, projectIds: [P1] }]), 'document');
    assert.match(sql, /document\.project_id IN/);
    assert.match(sql, /doc_owner\.id = document\.owner_id AND doc_owner\.user_id = :documentScopeUser/);
  });

  it('gives a project member the documents of others', () => {
    const { sql } = scopes.condition(scope([{ target: Target.others, projectIds: [P1] }]), 'document');
    assert.match(sql, /AND NOT \(EXISTS/);
  });
});
