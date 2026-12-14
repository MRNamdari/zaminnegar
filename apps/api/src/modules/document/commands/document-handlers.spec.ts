import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { DataSource, EntityManager } from 'typeorm';
import { DocumentStatus } from '@/common/enums/document-status.enum';
import { ProjectMismatchError } from '@/common/errors/project-mismatch.error';
import { AbilityFactory } from '../../auth/abilities/ability.factory';
import { AccessPolicyService } from '../../auth/abilities/access-policy.service';
import { PermissionDeniedError } from '../../auth/errors/permission-denied.error';
import { Action, ProjectRoleName, Resource, Target } from '../../auth/permissions';
import { OTHER_USER, P1, USER, perm, principal, projectRole, registry } from '../../auth/testing/principal.fixture';
import { OwnershipNotFoundError } from '../../parcel/errors/ownership-not-found.error';
import { Document } from '../entities/document.entity';
import { DocumentNotFoundError, DocumentOwnerRequiredError, InvalidDocumentTransitionError } from '../errors';
import { DocumentWorkflowService } from '../services/document-workflow.service';
import { CreateDocumentCommand } from './create-document.command';
import { CreateDocumentHandler } from './create-document.handler';
import { DeleteDocumentCommand } from './delete-document.command';
import { DeleteDocumentHandler } from './delete-document.handler';
import { UpdateDocumentCommand } from './update-document.command';
import { UpdateDocumentHandler } from './update-document.handler';

const PARCEL = 'parcel-1';
const OWNER = { id: 'owner-1', projectId: P1, userId: USER };
const OTHER_OWNER = { id: 'owner-2', projectId: P1, userId: 'user-3' };

/** The owner of land (what the `owner` role holds) and a manager (what `manager` holds on documents). */
const ownerPrincipal = principal([
  projectRole(P1, ProjectRoleName.owner, [
    perm(Resource.document, Action.create, Target.own),
    perm(Resource.document, Action.read, Target.own),
    perm(Resource.document, Action.update, Target.own),
    perm(Resource.document, Action.delete, Target.own),
  ]),
]);
const manager = principal(
  [
    projectRole(P1, 'manager', [
      perm(Resource.document, Action.create, Target.others),
      perm(Resource.document, Action.read, Target.others),
      perm(Resource.document, Action.update, Target.others),
      perm(Resource.document, Action.review, Target.others),
      perm(Resource.document, Action.approve, Target.others),
      perm(Resource.document, Action.reject, Target.others),
    ]),
  ],
  OTHER_USER,
);

const policy = new AccessPolicyService(new AbilityFactory(registry()), registry());
const entityManager = {} as EntityManager;
const dataSource = { transaction: <T>(work: (m: EntityManager) => Promise<T>) => work(entityManager) } as unknown as DataSource;

const makeDocument = (patch: Partial<Document> = {}): Document =>
  ({
    id: 'doc-1',
    projectId: P1,
    parcelId: PARCEL,
    ownerId: OWNER.id,
    title: 'Deed',
    description: null,
    status: DocumentStatus.pending,
    reviewedById: null,
    reviewedAt: null,
    rejectionReason: null,
    ...patch,
  }) as Document;

function fakes(options: { document?: Document | null; saveFails?: boolean } = {}) {
  const calls = { stored: [] as unknown[], discarded: [] as string[], saved: [] as Document[], deleted: [] as string[] };
  const document = options.document === undefined ? makeDocument() : options.document;
  const documents = {
    build: (data: Partial<Document>) => ({ id: 'new-doc', ...data }) as Document,
    save: async (entity: Document) => {
      if (options.saveFails) throw new Error('database is down');
      calls.saved.push(entity);
      return entity;
    },
    findByIdForUpdate: async () => document,
    deleteById: async (id: string) => (calls.deleted.push(id), true),
  };
  const owners = {
    findById: async (id: string) => [OWNER, OTHER_OWNER].find((o) => o.id === id) ?? null,
    findByUser: async (_project: string, userId: string) => [OWNER, OTHER_OWNER].find((o) => o.userId === userId) ?? null,
  };
  const storage = {
    store: async (file: unknown) => (calls.stored.push(file), '/dev/stored-file'),
    discard: async (path: string) => void calls.discarded.push(path),
  };
  const parcels = { findById: async (id: string) => (id === PARCEL ? { id: PARCEL, projectId: P1 } : null) };
  const ownerships = { find: async (_parcel: string, ownerId: string) => (ownerId === OWNER.id ? { parcelId: PARCEL, ownerId } : null) };
  return { calls, documents, owners, storage, parcels, ownerships };
}

const input = (patch: Record<string, unknown> = {}) => ({
  title: 'Deed',
  file: { buffer: Buffer.from('%PDF-1.7 content'), fileName: 'deed.pdf', mimeType: 'application/pdf', extension: 'pdf' },
  ...patch,
});

const createHandler = (f: ReturnType<typeof fakes>) =>
  new CreateDocumentHandler(dataSource, f.documents as never, f.parcels as never, f.ownerships as never, f.owners as never, f.storage as never, policy);

describe('CreateDocumentHandler', () => {
  it('stores the file, then saves a pending document for the caller\'s own share', async () => {
    const f = fakes();
    const document = await createHandler(f).execute(new CreateDocumentCommand(ownerPrincipal, PARCEL, input()));

    assert.equal(f.calls.stored.length, 1);
    assert.equal(document.status, DocumentStatus.pending);
    assert.equal(document.ownerId, OWNER.id);
    assert.equal(document.parcelId, PARCEL);
    assert.equal(document.projectId, P1);
    assert.equal(document.fileRemotePath, '/dev/stored-file');
    assert.equal(document.sizeBytes, Buffer.from('%PDF-1.7 content').length);
    assert.match(document.contentSha256, /^[0-9a-f]{64}$/);
    assert.deepEqual(f.calls.discarded, []);
  });

  it('removes the stored file when the document cannot be saved', async () => {
    const f = fakes({ saveFails: true });
    await assert.rejects(createHandler(f).execute(new CreateDocumentCommand(ownerPrincipal, PARCEL, input())), /database is down/);
    assert.deepEqual(f.calls.discarded, ['/dev/stored-file']);
  });

  it('refuses an owner who uploads for someone else, before anything is stored', async () => {
    const f = fakes();
    await assert.rejects(
      createHandler(f).execute(new CreateDocumentCommand(ownerPrincipal, PARCEL, input({ ownerId: OTHER_OWNER.id }))),
      PermissionDeniedError,
    );
    assert.equal(f.calls.stored.length, 0);
  });

  it('refuses a share that does not exist, before anything is stored', async () => {
    const f = fakes();
    await assert.rejects(
      createHandler(f).execute(new CreateDocumentCommand(manager, PARCEL, input({ ownerId: OTHER_OWNER.id }))),
      OwnershipNotFoundError,
    );
    assert.equal(f.calls.stored.length, 0);
  });

  it('refuses an owner of another project', async () => {
    const f = fakes();
    f.owners.findById = async () => ({ id: 'owner-9', projectId: 'project-2', userId: 'u' });
    await assert.rejects(
      createHandler(f).execute(new CreateDocumentCommand(manager, PARCEL, input({ ownerId: 'owner-9' }))),
      ProjectMismatchError,
    );
  });

  it('asks for an ownerId when the caller has no owner record', async () => {
    const f = fakes();
    await assert.rejects(createHandler(f).execute(new CreateDocumentCommand(manager, PARCEL, input())), DocumentOwnerRequiredError);
  });

  it('lets a member with `create` on others upload on behalf of an owner', async () => {
    const f = fakes();
    const document = await createHandler(f).execute(new CreateDocumentCommand(manager, PARCEL, input({ ownerId: OWNER.id })));
    assert.equal(document.ownerId, OWNER.id);
  });
});

describe('deciding on a document', () => {
  const workflow = (f: ReturnType<typeof fakes>) => new DocumentWorkflowService(dataSource, f.documents as never, f.owners as never, policy);

  it('approves a pending document and records who decided and when', async () => {
    const f = fakes();
    const document = await workflow(f).decide(manager, 'doc-1', Action.approve);
    assert.equal(document.status, DocumentStatus.approved);
    assert.equal(document.reviewedById, OTHER_USER);
    assert.ok(document.reviewedAt instanceof Date);
    assert.equal(document.rejectionReason, null);
  });

  it('picks a pending document up for review, then rejects it with the reason', async () => {
    const f = fakes();
    const picked = await workflow(f).decide(manager, 'doc-1', Action.review);
    assert.equal(picked.status, DocumentStatus.review);
    const rejected = await workflow(f).decide(manager, 'doc-1', Action.reject, 'The scan is unreadable');
    assert.equal(rejected.status, DocumentStatus.rejected);
    assert.equal(rejected.rejectionReason, 'The scan is unreadable');
  });

  it('refuses to decide twice', async () => {
    const f = fakes({ document: makeDocument({ status: DocumentStatus.approved }) });
    await assert.rejects(workflow(f).decide(manager, 'doc-1', Action.reject, 'late'), InvalidDocumentTransitionError);
    await assert.rejects(workflow(f).decide(manager, 'doc-1', Action.approve), InvalidDocumentTransitionError);
  });

  it('refuses the owner, who holds no decision', async () => {
    const f = fakes();
    await assert.rejects(workflow(f).decide(ownerPrincipal, 'doc-1', Action.approve), PermissionDeniedError);
  });

  it('refuses a member who owns the document (decisions are on `others` only)', async () => {
    const own = principal([...manager.assignments], OWNER.userId);
    const f = fakes();
    await assert.rejects(workflow(f).decide(own, 'doc-1', Action.approve), PermissionDeniedError);
  });

  it('answers 404 for a document that is gone', async () => {
    const f = fakes({ document: null });
    await assert.rejects(workflow(f).decide(manager, 'doc-1', Action.approve), DocumentNotFoundError);
  });
});

describe('editing and deleting', () => {
  const update = (f: ReturnType<typeof fakes>) =>
    new UpdateDocumentHandler(dataSource, f.documents as never, new DocumentWorkflowService(dataSource, f.documents as never, f.owners as never, policy));
  const remove = (f: ReturnType<typeof fakes>) =>
    new DeleteDocumentHandler(dataSource, f.documents as never, new DocumentWorkflowService(dataSource, f.documents as never, f.owners as never, policy));

  for (const status of [DocumentStatus.pending, DocumentStatus.review, DocumentStatus.rejected]) {
    it(`lets the owner edit and delete their ${status} document`, async () => {
      const f = fakes({ document: makeDocument({ status }) });
      const updated = await update(f).execute(new UpdateDocumentCommand(ownerPrincipal, 'doc-1', { title: 'New title', description: '' }));
      assert.equal(updated.title, 'New title');
      assert.equal(updated.description, null);
      await remove(f).execute(new DeleteDocumentCommand(ownerPrincipal, 'doc-1'));
      assert.deepEqual(f.calls.deleted, ['doc-1']);
    });
  }

  it('locks an approved document for its owner', async () => {
    const f = fakes({ document: makeDocument({ status: DocumentStatus.approved }) });
    await assert.rejects(update(f).execute(new UpdateDocumentCommand(ownerPrincipal, 'doc-1', { title: 'x' })), PermissionDeniedError);
    await assert.rejects(remove(f).execute(new DeleteDocumentCommand(ownerPrincipal, 'doc-1')), PermissionDeniedError);
    assert.deepEqual(f.calls.deleted, []);
  });

  it('refuses an owner who edits another owner\'s document', async () => {
    const f = fakes({ document: makeDocument({ ownerId: OTHER_OWNER.id }) });
    await assert.rejects(update(f).execute(new UpdateDocumentCommand(ownerPrincipal, 'doc-1', { title: 'x' })), PermissionDeniedError);
  });

  it('asks for something to change', () => {
    const f = fakes();
    assert.throws(() => update(f).execute(new UpdateDocumentCommand(ownerPrincipal, 'doc-1', {})), /Send a title/);
  });
});
