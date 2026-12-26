import assert from 'node:assert/strict';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { DataSource } from 'typeorm';
import { Pool } from 'pg';
import { DocumentStatus } from '@/common/enums/document-status.enum';
import { TicketSubject } from '@/common/enums/ticket-subject.enum';
import { ExplicitNamingStrategy } from '@/database/naming/explicit-naming.strategy';
import { AbilityFactory } from '../auth/abilities/ability.factory';
import { AccessPolicyService } from '../auth/abilities/access-policy.service';
import { QueryScopeService } from '../auth/access/query-scope';
import type { Principal } from '../auth/auth.types';
import { Action, ProjectRoleName, Resource, Target } from '../auth/permissions';
import { perm, principal, projectRole, registry } from '../auth/testing/principal.fixture';
import { CreateDocumentCommand } from '../document/commands/create-document.command';
import { CreateDocumentHandler } from '../document/commands/create-document.handler';
import { DeleteDocumentCommand } from '../document/commands/delete-document.command';
import { DeleteDocumentHandler } from '../document/commands/delete-document.handler';
import { Document } from '../document/entities/document.entity';
import { DocumentRepository } from '../document/repositories/document.repository';
import { DocumentWorkflowService } from '../document/services/document-workflow.service';
import type { DocumentStorageService } from '../document/services/document-storage.service';
import { Owner } from '../owner/entities/owner.entity';
import { OwnerRepository } from '../owner/repositories/owner.repository';
import { ParcelOwnership } from '../parcel/entities/parcel-ownership.entity';
import { Parcel } from '../parcel/entities/parcel.entity';
import { ParcelOwnershipRepository } from '../parcel/repositories/parcel-ownership.repository';
import { ParcelRepository } from '../parcel/repositories/parcel.repository';
import { CreateTicketCommand, type CreateTicketInput } from './commands/create-ticket.command';
import { CreateTicketHandler } from './commands/create-ticket.handler';
import { SendTicketMessageCommand } from './commands/send-ticket-message.command';
import { SendTicketMessageHandler } from './commands/send-ticket-message.handler';
import { TicketMessage } from './entities/ticket-message.entity';
import { Ticket } from './entities/ticket.entity';
import { TicketDocumentNotAttachableError } from './errors';
import { GetTicketMessagesHandler } from './queries/get-ticket-messages.handler';
import { GetTicketMessagesQuery } from './queries/get-ticket-messages.query';
import { TicketMessageRepository } from './repositories/ticket-message.repository';
import { TicketRepository } from './repositories/ticket.repository';
import { TicketAccessService } from './services/ticket-access.service';
import { TicketAttachmentService } from './services/ticket-attachment.service';
import { databaseConfig, databaseEnabled, databaseSkipReason, makeIds, seedWorld, uid } from './testing/database.fixture';
import { OWNER_GRANTS, STAFF_GRANTS } from './testing/ticket.fixture';

/**
 * Tickets and the document module together: documents are uploaded by the real `CreateDocumentHandler` (only the file
 * server is faked), reviewed and deleted by the real document handlers, and referenced from tickets. It shows that
 * the tickets add nothing to the document side: no new file storage, no change to a document by being attached, no
 * orphaned file when a ticket fails, and the review and deletion rules untouched.
 *
 * The acting user reaches the database as `app.user_id` in the transaction, which is what fills `created_by` (the
 * audit context that does it in the application is not part of this repository snapshot, so it is imitated here).
 */
const ownerGrants = [
  ...OWNER_GRANTS,
  perm(Resource.document, Action.create, Target.own),
  perm(Resource.document, Action.update, Target.own),
  perm(Resource.document, Action.delete, Target.own),
];
const staffGrants = [
  ...STAFF_GRANTS,
  perm(Resource.document, Action.review, Target.others),
  perm(Resource.document, Action.approve, Target.others),
  perm(Resource.document, Action.reject, Target.others),
  perm(Resource.document, Action.delete, Target.others),
];

describe('tickets and documents', { skip: !databaseEnabled && databaseSkipReason }, () => {
  let ds: DataSource;
  let pool: Pool;

  const ids = makeIds();
  const { project1, ownerUser, staffUser, otherUser, parcelA, parcelB, owner1 } = ids;
  const ownerP = principal([projectRole(project1, ProjectRoleName.owner, ownerGrants)], ownerUser);
  const otherOwnerP = principal([projectRole(project1, ProjectRoleName.owner, ownerGrants)], otherUser);
  const staffP = principal([projectRole(project1, 'manager', staffGrants)], staffUser);

  const reg = registry();
  const scopes = new QueryScopeService(reg);
  const policy = new AccessPolicyService(new AbilityFactory(reg), reg);

  /** The file server, in memory: what it was given and what was asked to be discarded. */
  const stored: string[] = [];
  const discarded: string[] = [];
  const storage = {
    store: async () => {
      const path = `/fake/${uid()}`;
      stored.push(path);
      return path;
    },
    discard: async (path: string) => void discarded.push(path),
  } as unknown as DocumentStorageService;

  /** A data source whose transactions run on behalf of `user`, like the application's audit context does. */
  const acting = (user: string): DataSource =>
    ({
      transaction: <T>(work: (manager: never) => Promise<T>) =>
        ds.transaction(async (manager) => {
          await manager.query(`SELECT set_config('app.user_id', $1, true)`, [user]);
          return work(manager as never);
        }),
    }) as unknown as DataSource;

  let documents: DocumentRepository;
  let tickets: TicketRepository;
  let messages: TicketMessageRepository;
  let owners: OwnerRepository;
  let parcels: ParcelRepository;
  let ownerships: ParcelOwnershipRepository;
  let access: TicketAccessService;
  let attachments: TicketAttachmentService;
  let documentWorkflow: (user: string) => DocumentWorkflowService;

  const file = (name = 'deed.pdf') => ({
    buffer: Buffer.from(`content of ${name} ${uid()}`),
    fileName: name,
    mimeType: 'application/pdf',
    extension: 'pdf',
  });
  const upload = (actor: Principal, parcelId: string, ownerId?: string, title = 'Deed') =>
    new CreateDocumentHandler(acting(actor.user.id), documents, parcels, ownerships, owners, storage, policy).execute(
      new CreateDocumentCommand(actor, parcelId, { title, ownerId, file: file() }),
    );
  const open = (actor: Principal, patch: Partial<CreateTicketInput> = {}) =>
    new CreateTicketHandler(acting(actor.user.id), tickets, messages, parcels, ownerships, owners, attachments, policy).execute(
      new CreateTicketCommand(actor, {
        projectId: project1,
        parcelId: parcelA,
        subject: TicketSubject.DOCUMENT_ISSUE,
        title: '123',
        content: 'About my deed',
        ...patch,
      }),
    );
  const send = (actor: Principal, ticketId: string, documentIds: string[]) =>
    new SendTicketMessageHandler(acting(actor.user.id), tickets, messages, access, attachments).execute(
      new SendTicketMessageCommand(actor, ticketId, { content: 'see the attached', documentIds }),
    );
  const conversation = (actor: Principal, ticketId: string) =>
    new GetTicketMessagesHandler(tickets, messages, access).execute(new GetTicketMessagesQuery(actor, ticketId, { page: 1, limit: 50 }));
  const row = async (documentId: string) => (await pool.query(`SELECT * FROM documents WHERE id = $1`, [documentId])).rows[0];

  before(async () => {
    pool = new Pool({ ...databaseConfig, max: 5 });
    await seedWorld(pool, ids);
    ds = new DataSource({
      type: 'postgres',
      host: databaseConfig.host,
      port: databaseConfig.port,
      username: databaseConfig.user,
      password: databaseConfig.password,
      database: databaseConfig.database,
      uuidExtension: 'pgcrypto',
      namingStrategy: new ExplicitNamingStrategy(),
      synchronize: false,
      entities: [join(__dirname, '..', '*', 'entities', '*.entity.{ts,js}')],
    });
    await ds.initialize();
    documents = new DocumentRepository(ds.getRepository(Document), scopes);
    tickets = new TicketRepository(ds.getRepository(Ticket), scopes);
    messages = new TicketMessageRepository(ds.getRepository(TicketMessage));
    owners = new OwnerRepository(ds.getRepository(Owner), scopes);
    parcels = new ParcelRepository(ds.getRepository(Parcel), scopes);
    ownerships = new ParcelOwnershipRepository(ds.getRepository(ParcelOwnership), scopes);
    access = new TicketAccessService(owners, policy);
    attachments = new TicketAttachmentService(documents, policy);
    documentWorkflow = (user) => new DocumentWorkflowService(acting(user), documents, owners, policy);
  });

  after(async () => {
    await ds?.destroy();
    await pool?.end();
  });

  describe('uploading for a ticket, through the document module', () => {
    it("an owner's upload is attached to the ticket they open, and the database knows who uploaded it", async () => {
      const document = await upload(ownerP, parcelA);
      const stored1 = await row(document.id);
      assert.deepEqual([stored1.owner_id, stored1.created_by, stored1.status], [owner1, ownerUser, 'pending']);

      const ticket = await open(ownerP, { documentIds: [document.id] });
      const [message] = (await conversation(ownerP, ticket.id)).items;
      assert.deepEqual(
        message.attachments?.map((a) => a.documentId),
        [document.id],
      );
      assert.equal((await pool.query(`SELECT created_by, sender_id FROM ticket_messages WHERE id = $1`, [message.id])).rows[0].created_by, ownerUser);
      assert.equal((await pool.query(`SELECT created_by FROM tickets WHERE id = $1`, [ticket.id])).rows[0].created_by, ownerUser);
    });

    it("staff upload for the owner (owner = the ticket's owner, creator = the staff member) and attach it to their message", async () => {
      const ticket = await open(ownerP);
      const document = await upload(staffP, parcelA, owner1, 'Corrected deed');
      const stored1 = await row(document.id);
      assert.deepEqual([stored1.owner_id, stored1.created_by, stored1.project_id, stored1.parcel_id], [owner1, staffUser, project1, parcelA]);

      const message = await send(staffP, ticket.id, [document.id]);
      assert.deepEqual(
        message.attachments?.map((a) => a.documentId),
        [document.id],
      );
      assert.equal(message.fromOwner, false);
    });

    it("whoever did not upload a document cannot attach it: the owner not staff's, staff not the owner's", async () => {
      const ticket = await open(ownerP);
      const byOwner = await upload(ownerP, parcelA);
      const byStaff = await upload(staffP, parcelA, owner1);
      await assert.rejects(send(ownerP, ticket.id, [byStaff.id]), TicketDocumentNotAttachableError);
      await assert.rejects(send(staffP, ticket.id, [byOwner.id]), TicketDocumentNotAttachableError);
      await assert.rejects(send(otherOwnerP, ticket.id, [byOwner.id]), /not found|TICKET_NOT_FOUND/i, 'another owner cannot even reach the ticket');
    });

    it('a document that differs from the ticket in just the parcel, or just the owner, cannot be attached', async () => {
      // the second owner holds a share in both parcels, so each of these differs from the ticket in exactly one thing
      const ticket = await open(otherOwnerP); // owner 2, parcel A
      const otherParcelSameOwner = await upload(otherOwnerP, parcelB); // owner 2, parcel B: uploaded by the sender
      await assert.rejects(send(otherOwnerP, ticket.id, [otherParcelSameOwner.id]), TicketDocumentNotAttachableError, 'parcel differs');

      const sameParcelOtherOwner = await upload(staffP, parcelA, owner1); // owner 1, parcel A: uploaded by the sender
      await assert.rejects(send(staffP, ticket.id, [sameParcelOtherOwner.id]), TicketDocumentNotAttachableError, 'owner differs');

      const matching = await upload(otherOwnerP, parcelA); // owner 2, parcel A
      assert.equal((await send(otherOwnerP, ticket.id, [matching.id])).attachments?.length, 1, 'and the matching one goes through');
    });
  });

  describe('attaching does nothing to a document', () => {
    it('leaves the row exactly as it was, whatever its review state', async () => {
      const document = await upload(ownerP, parcelA);
      const ticket = await open(ownerP);
      const before = await row(document.id);
      await send(ownerP, ticket.id, [document.id]);
      assert.deepEqual(await row(document.id), before);

      await documentWorkflow(staffUser).decide(staffP, document.id, Action.review);
      const reviewed = await row(document.id);
      assert.equal(reviewed.status, 'review');
      await send(ownerP, ticket.id, [document.id]);
      assert.deepEqual(await row(document.id), reviewed, 'attaching a document under review changes nothing about it');
    });

    it('is not what decides a review: the document workflow still applies its own rules', async () => {
      const document = await upload(ownerP, parcelA);
      const ticket = await open(ownerP, { documentIds: [document.id] });

      await documentWorkflow(staffUser).decide(staffP, document.id, Action.approve);
      const approved = (await conversation(staffP, ticket.id)).items[0].attachments?.[0].document;
      assert.equal(approved?.status, DocumentStatus.approved, 'the ticket shows the review state as it is now');

      // an approved document is final: the document workflow refuses a rejection, ticket or no ticket
      await assert.rejects(documentWorkflow(staffUser).decide(staffP, document.id, Action.reject, 'too late'), /transition|approved/i);
      assert.equal((await row(document.id)).status, 'approved');
    });

    it('can still be attached after a rejection, and shows it', async () => {
      const document = await upload(ownerP, parcelA);
      await documentWorkflow(staffUser).decide(staffP, document.id, Action.reject, 'unreadable scan');
      const ticket = await open(ownerP, { documentIds: [document.id] });
      assert.equal((await conversation(staffP, ticket.id)).items[0].attachments?.[0].document?.status, DocumentStatus.rejected);
    });
  });

  describe('deleting a document that is on a ticket', () => {
    it('follows the document rules: the owner may delete a pending one, and it leaves the conversation, not the ticket', async () => {
      const document = await upload(ownerP, parcelA);
      const ticket = await open(ownerP, { documentIds: [document.id] });
      const discardedBefore = discarded.length;

      await new DeleteDocumentHandler(acting(ownerUser), documents, documentWorkflow(ownerUser)).execute(
        new DeleteDocumentCommand(ownerP, document.id),
      );

      const [message] = (await conversation(ownerP, ticket.id)).items;
      assert.equal(message.content, 'About my deed');
      assert.deepEqual(message.attachments, [], 'a deleted document is no longer listed');
      assert.equal(
        (await pool.query(`SELECT count(*)::int AS n FROM ticket_message_documents WHERE document_id = $1`, [document.id])).rows[0].n,
        1,
        'the link is history and stays',
      );
      assert.equal(discarded.length, discardedBefore, 'deleting touches no file: the document module soft-deletes');
      await assert.rejects(send(ownerP, ticket.id, [document.id]), TicketDocumentNotAttachableError, 'and it cannot be attached again');
    });

    it('is refused once approved, exactly as without a ticket', async () => {
      const document = await upload(ownerP, parcelA);
      await open(ownerP, { documentIds: [document.id] });
      await documentWorkflow(staffUser).decide(staffP, document.id, Action.approve);
      await assert.rejects(
        new DeleteDocumentHandler(acting(ownerUser), documents, documentWorkflow(ownerUser)).execute(new DeleteDocumentCommand(ownerP, document.id)),
      );
      assert.equal((await row(document.id)).deleted_at, null);
    });
  });

  describe('files and failed tickets', () => {
    it('a ticket that fails after the upload leaves an ordinary document and no orphaned file', async () => {
      const document = await upload(ownerP, parcelA);
      const filesBefore = stored.length;
      const discardedBefore = discarded.length;

      // the upload succeeded; opening the ticket fails (a parcel the owner holds no share in)
      await assert.rejects(open(ownerP, { parcelId: parcelB, documentIds: [document.id] }));

      assert.equal(stored.length, filesBefore, 'the ticket commands store no file');
      assert.equal(discarded.length, discardedBefore, 'and so have none to discard');
      const kept = await row(document.id);
      assert.deepEqual([kept.deleted_at, kept.status], [null, 'pending'], 'the document is a normal parcel document, reviewed like any other');

      const ticket = await open(ownerP, { documentIds: [document.id] }); // the retry just references it again
      assert.equal((await conversation(ownerP, ticket.id)).items[0].attachments?.length, 1);
    });

    it('a document may travel with several messages and tickets of the same parcel and owner', async () => {
      const document = await upload(ownerP, parcelA);
      const first = await open(ownerP, { documentIds: [document.id] });
      const second = await open(ownerP, { documentIds: [document.id] });
      await send(ownerP, first.id, [document.id]);
      assert.equal((await pool.query(`SELECT count(*)::int AS n FROM ticket_message_documents WHERE document_id = $1`, [document.id])).rows[0].n, 3);
      assert.notEqual(first.id, second.id);
    });
  });
});
