import assert from 'node:assert/strict';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { DataSource, type Logger } from 'typeorm';
import { TicketStatus } from '@/common/enums/ticket-status.enum';
import { TicketSubject } from '@/common/enums/ticket-subject.enum';
import { ProjectMismatchError } from '@/common/errors/project-mismatch.error';
import { ExplicitNamingStrategy } from '@/database/naming/explicit-naming.strategy';
import { Pool } from 'pg';
import { AbilityFactory } from '../auth/abilities/ability.factory';
import { AccessPolicyService } from '../auth/abilities/access-policy.service';
import { QueryScopeService } from '../auth/access/query-scope';
import type { Principal } from '../auth/auth.types';
import { ProjectRoleName } from '../auth/permissions';
import { principal, projectRole, registry } from '../auth/testing/principal.fixture';
import { Document } from '../document/entities/document.entity';
import { DocumentRepository } from '../document/repositories/document.repository';
import { Owner } from '../owner/entities/owner.entity';
import { OwnerRepository } from '../owner/repositories/owner.repository';
import { ParcelOwnership } from '../parcel/entities/parcel-ownership.entity';
import { Parcel } from '../parcel/entities/parcel.entity';
import { OwnershipNotFoundError } from '../parcel/errors/ownership-not-found.error';
import { ParcelOwnershipRepository } from '../parcel/repositories/parcel-ownership.repository';
import { ParcelRepository } from '../parcel/repositories/parcel.repository';
import { ProjectNotFoundError } from '../project/errors/project-not-found.error';
import { ChangeTicketStatusCommand } from './commands/change-ticket-status.command';
import { ChangeTicketStatusHandler, CloseTicketHandler } from './commands/change-ticket-status.handler';
import { CloseTicketCommand } from './commands/close-ticket.command';
import { CreateTicketCommand, type CreateTicketInput } from './commands/create-ticket.command';
import { CreateTicketHandler } from './commands/create-ticket.handler';
import { SendTicketMessageCommand } from './commands/send-ticket-message.command';
import { SendTicketMessageHandler } from './commands/send-ticket-message.handler';
import { TicketMessageDocument } from './entities/ticket-message-document.entity';
import { TicketMessage } from './entities/ticket-message.entity';
import { Ticket } from './entities/ticket.entity';
import { InvalidTicketTransitionError, TicketClosedError, TicketNotFoundError } from './errors';
import { GetAllTicketsQuery } from './queries/get-all-tickets.query';
import { GetOwnerTicketsQuery } from './queries/get-owner-tickets.query';
import { GetTicketMessagesHandler } from './queries/get-ticket-messages.handler';
import { GetTicketMessagesQuery } from './queries/get-ticket-messages.query';
import { GetTicketHandler } from './queries/get-ticket.handler';
import { GetTicketQuery } from './queries/get-ticket.query';
import { GetAllTicketsHandler, GetOwnerTicketsHandler } from './queries/ticket-list.handlers';
import { TicketMessageRepository } from './repositories/ticket-message.repository';
import { TicketRepository } from './repositories/ticket.repository';
import { TicketAccessService } from './services/ticket-access.service';
import { TicketAttachmentService } from './services/ticket-attachment.service';
import { TicketWorkflowService } from './services/ticket-workflow.service';
import { OWNER_GRANTS, STAFF_GRANTS, VIEWER_GRANTS } from './testing/ticket.fixture';
import { databaseConfig, databaseEnabled, databaseSkipReason, makeIds, seedWorld } from './testing/database.fixture';

/**
 * The real handlers and repositories against a real PostgreSQL that has every migration applied (see
 * `testing/database.fixture.ts` for what it needs). What the unit specs cannot show: that the transaction really
 * rolls back, that closing and writing never both win, and what the queries really select. `app.user_id` is not set
 * here (the audit context belongs to the application), so `created_by` stays empty; the fixtures set the uploader of
 * their documents themselves.
 */
/** The fields of an entity that were actually loaded (class fields exist on every instance, as undefined, when not). */
const loaded = (entity: object | null | undefined): string[] =>
  Object.entries(entity ?? {})
    .filter(([, value]) => value !== undefined)
    .map(([key]) => key)
    .sort();

class QueryCounter implements Logger {
  count = 0;
  logQuery(): void {
    this.count++;
  }
  logQueryError(): void {}
  logQuerySlow(): void {}
  logSchemaBuild(): void {}
  logMigration(): void {}
  log(): void {}
}

describe('ticketing against the database', { skip: !databaseEnabled && databaseSkipReason }, () => {
  const counter = new QueryCounter();
  let ds: DataSource;
  let pool: Pool;

  const ids = makeIds();
  const { project1, project2, ownerUser, staffUser, otherUser, parcelA, parcelB, parcelC, owner1, doc } = ids;

  const reg = registry();
  const scopes = new QueryScopeService(reg);
  const policy = new AccessPolicyService(new AbilityFactory(reg), reg);

  const ownerP = principal(
    [projectRole(project1, ProjectRoleName.owner, OWNER_GRANTS), projectRole(project2, ProjectRoleName.owner, OWNER_GRANTS)],
    ownerUser,
  );
  const otherOwnerP = principal([projectRole(project1, ProjectRoleName.owner, OWNER_GRANTS)], otherUser);
  const staffP = principal([projectRole(project1, 'manager', STAFF_GRANTS)], staffUser);
  const viewerP = principal([projectRole(project1, 'viewer', VIEWER_GRANTS)], 'b0000000-0000-4000-8000-000000000001');

  // The application as the module wires it, built by hand.
  let tickets: TicketRepository;
  let messages: TicketMessageRepository;
  let access: TicketAccessService;
  let attachments: TicketAttachmentService;
  let owners: OwnerRepository;
  let parcels: ParcelRepository;
  let ownerships: ParcelOwnershipRepository;
  let workflow: TicketWorkflowService;

  const create = (actor: Principal, input: Partial<CreateTicketInput> = {}, messagesRepo: TicketMessageRepository = messages) =>
    new CreateTicketHandler(ds, tickets, messagesRepo, parcels, ownerships, owners, attachments, policy).execute(
      new CreateTicketCommand(actor, {
        projectId: project1,
        parcelId: parcelA,
        subject: TicketSubject.PARCEL_ISSUE,
        title: 'title of the ticket',
        content: 'Help with my parcel',
        ...input,
      }),
    );
  const send = (
    actor: Principal,
    ticketId: string,
    content = 'a message',
    documentIds: string[] = [],
    messagesRepo: TicketMessageRepository = messages,
  ) =>
    new SendTicketMessageHandler(ds, tickets, messagesRepo, access, attachments).execute(
      new SendTicketMessageCommand(actor, ticketId, { content, documentIds }),
    );
  const change = (actor: Principal, ticketId: string, status: TicketStatus) =>
    new ChangeTicketStatusHandler(workflow).execute(new ChangeTicketStatusCommand(actor, ticketId, status));
  const close = (actor: Principal, ticketId: string) => new CloseTicketHandler(workflow).execute(new CloseTicketCommand(actor, ticketId));
  const page = (actor: Principal, ticketId: string, p = 1, limit = 20) =>
    new GetTicketMessagesHandler(tickets, messages, access).execute(new GetTicketMessagesQuery(actor, ticketId, { page: p, limit }));

  const rows = async <T>(sql: string, params: unknown[] = []): Promise<T[]> => (await pool.query(sql, params)).rows as T[];
  const countOf = async (sql: string, params: unknown[] = []): Promise<number> => Number((await rows<{ n: string }>(sql, params))[0].n);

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
      extra: { max: 30 },
      logger: counter,
      logging: ['query'],
    });
    await ds.initialize();

    tickets = new TicketRepository(ds.getRepository(Ticket), scopes);
    messages = new TicketMessageRepository(ds.getRepository(TicketMessage));
    owners = new OwnerRepository(ds.getRepository(Owner), scopes);
    parcels = new ParcelRepository(ds.getRepository(Parcel), scopes);
    ownerships = new ParcelOwnershipRepository(ds.getRepository(ParcelOwnership), scopes);
    const documents = new DocumentRepository(ds.getRepository(Document), scopes);
    access = new TicketAccessService(owners, policy);
    attachments = new TicketAttachmentService(documents, policy);
    workflow = new TicketWorkflowService(ds, tickets, access);
  });

  after(async () => {
    await ds?.destroy();
    await pool?.end();
  });

  describe('opening a ticket', () => {
    it("stores the ticket, its first message and the attachment together, for the caller's share", async () => {
      const ticket = await create(ownerP, { content: '  First request  ', documentIds: [doc.ownerUpload] });
      const stored = await rows<{ status: string; owner_id: string; project_id: string; parcel_id: string; closed_at: Date | null }>(
        `SELECT * FROM tickets WHERE id = $1`,
        [ticket.id],
      );
      assert.deepEqual(
        [stored[0].status, stored[0].owner_id, stored[0].project_id, stored[0].parcel_id, stored[0].closed_at],
        ['OPEN', owner1, project1, parcelA, null],
      );

      const conversation = await page(ownerP, ticket.id);
      assert.equal(conversation.total, 1);
      assert.equal(conversation.items[0].content, 'First request');
      assert.equal(conversation.items[0].senderId, ownerUser);
      assert.deepEqual(
        conversation.items[0].attachments?.map((a) => a.documentId),
        [doc.ownerUpload],
      );
    });

    it('refuses a parcel of another project, a share the owner does not hold, and a project the caller is not in', async () => {
      await assert.rejects(create(ownerP, { projectId: project2, parcelId: parcelA }), ProjectMismatchError);
      await assert.rejects(create(ownerP, { parcelId: parcelC }), ProjectMismatchError);
      await assert.rejects(create(ownerP, { parcelId: parcelB }), OwnershipNotFoundError);
      await assert.rejects(create(staffP), /PERMISSION_DENIED|permission/i);
      await assert.rejects(create(viewerP, { projectId: project2 }), ProjectNotFoundError);
    });

    it('rolls everything back when the attachments fail, leaving no ticket behind', async () => {
      class FailingMessages extends TicketMessageRepository {
        override async attach(...args: Parameters<TicketMessageRepository['attach']>): Promise<TicketMessageDocument[]> {
          await super.attach(...args); // the links are written, then it fails
          throw new Error('boom');
        }
      }
      const failing = new FailingMessages(ds.getRepository(TicketMessage));
      const content = `rollback-${Date.now()}`;
      await assert.rejects(create(ownerP, { content, documentIds: [doc.ownerUpload] }, failing), /boom/);
      assert.equal(await countOf(`SELECT count(*) AS n FROM ticket_messages WHERE content = $1`, [content]), 0);
      const before = await countOf(`SELECT count(*) AS n FROM tickets WHERE owner_id = $1`, [owner1]);
      await assert.rejects(create(ownerP, { content, documentIds: [doc.ownerUpload] }, failing), /boom/);
      assert.equal(await countOf(`SELECT count(*) AS n FROM tickets WHERE owner_id = $1`, [owner1]), before);
    });
  });

  describe('messages', () => {
    it('are added by the owner and by several staff members, and attach what each uploaded', async () => {
      const ticket = await create(ownerP);
      await send(ownerP, ticket.id, 'from the owner', [doc.ownerUpload]);
      await send(staffP, ticket.id, 'from staff', [doc.staffUpload]);
      const conversation = await page(staffP, ticket.id);
      assert.deepEqual(
        conversation.items.map((m) => m.content),
        ['Help with my parcel', 'from the owner', 'from staff'],
      );
      assert.deepEqual(
        conversation.items.map((m) => m.senderId),
        [ownerUser, ownerUser, staffUser],
      );
    });

    it('show only the metadata of an attachment: never the file path, the hash or who uploaded it', async () => {
      const ticket = await create(ownerP, { documentIds: [doc.ownerUpload] });
      const [message] = (await page(ownerP, ticket.id)).items;
      const attached = message.attachments?.[0].document as unknown as Record<string, unknown>;
      assert.deepEqual(loaded(attached), ['fileName', 'id', 'mimeType', 'sizeBytes', 'status', 'title']);
    });

    it('leave out a document deleted since, and keep the message', async () => {
      const ticket = await create(ownerP, { documentIds: [doc.ownerUpload] });
      await pool.query(`UPDATE documents SET deleted_at = now() WHERE id = $1`, [doc.ownerUpload]);
      try {
        const [message] = (await page(ownerP, ticket.id)).items;
        assert.equal(message.content, 'Help with my parcel');
        assert.deepEqual(message.attachments, []);
        assert.equal(
          (await countOf(`SELECT count(*) AS n FROM ticket_message_documents WHERE document_id = $1`, [doc.ownerUpload])) > 0,
          true,
          'the link itself is kept',
        );
      } finally {
        await pool.query(`UPDATE documents SET deleted_at = NULL WHERE id = $1`, [doc.ownerUpload]);
      }
    });

    it('are paged oldest first, with a constant number of queries however many there are', async () => {
      const ticket = await create(ownerP, { documentIds: [doc.ownerUpload] });
      for (let i = 1; i <= 24; i++) await send(i % 2 ? ownerP : staffP, ticket.id, `message ${i}`, i % 3 === 0 && i % 2 ? [doc.ownerUpload] : []);

      const first = await page(ownerP, ticket.id, 1, 10);
      const third = await page(ownerP, ticket.id, 3, 10);
      assert.deepEqual([first.total, first.items.length, third.items.length], [25, 10, 5]);
      assert.deepEqual(first.items.map((m) => m.content).slice(0, 3), ['Help with my parcel', 'message 1', 'message 2']);

      const measure = async (limit: number) => {
        const ticketRow = await tickets.findById(ticket.id);
        assert.ok(ticketRow);
        counter.count = 0;
        await messages.findPage(ticket.id, { page: 1, limit });
        return counter.count;
      };
      const [small, large] = [await measure(3), await measure(25)];
      assert.equal(small, large, 'the number of queries does not grow with the page');
      assert.ok(large <= 3, `a page of messages takes ${large} queries`);
    });

    it('are refused by a closed ticket, and by nobody who cannot answer it', async () => {
      const ticket = await create(ownerP);
      await assert.rejects(send(viewerP, ticket.id), /permission/i);
      await assert.rejects(send(otherOwnerP, ticket.id), TicketNotFoundError);
      await close(staffP, ticket.id);
      await assert.rejects(send(ownerP, ticket.id), TicketClosedError);
      await assert.rejects(send(staffP, ticket.id), TicketClosedError);
    });
  });

  describe('lists', () => {
    // A world of its own, so that the totals are exact.
    const listIds = makeIds();
    const listOwner = principal([projectRole(listIds.project1, ProjectRoleName.owner, OWNER_GRANTS)], listIds.ownerUser);
    const listOther = principal([projectRole(listIds.project1, ProjectRoleName.owner, OWNER_GRANTS)], listIds.otherUser);
    const listStaff = principal([projectRole(listIds.project1, 'manager', STAFF_GRANTS)], listIds.staffUser);
    const listCreate = (actor: Principal, patch: Partial<CreateTicketInput> = {}) =>
      new CreateTicketHandler(ds, tickets, messages, parcels, ownerships, owners, attachments, policy).execute(
        new CreateTicketCommand(actor, {
          projectId: listIds.project1,
          parcelId: listIds.parcelA,
          subject: TicketSubject.OTHER,
          title: 'title of the ticket',
          content: 'hello',
          ...patch,
        }),
      );
    const filter = (patch = {}) => ({ page: 1, limit: 10, ...patch });

    before(async () => {
      await seedWorld(pool, listIds);
      for (let i = 0; i < 25; i++) await listCreate(listOwner, { content: `ticket ${i}` });
      await listCreate(listOther, { parcelId: listIds.parcelB, content: "the other owner's" });
    });

    it('give each owner their own tickets only, newest first, a page at a time', async () => {
      const mine = new GetOwnerTicketsHandler(tickets, policy);
      const p1 = await mine.execute(new GetOwnerTicketsQuery(listOwner, filter()));
      const p3 = await mine.execute(new GetOwnerTicketsQuery(listOwner, filter({ page: 3 })));
      assert.deepEqual([p1.total, p1.items.length, p3.items.length], [25, 10, 5]);
      const times = p1.items.map((t) => t.createdAt.getTime());
      assert.deepEqual(
        times,
        [...times].sort((a, b) => b - a),
      );
      assert.equal((await mine.execute(new GetOwnerTicketsQuery(listOther, filter()))).total, 1);
      assert.equal((await mine.execute(new GetOwnerTicketsQuery(listStaff, filter()))).total, 0, 'staff have no tickets of their own here');
    });

    it("give staff everybody's tickets, filtered, and an owner never more than their own", async () => {
      const all = new GetAllTicketsHandler(tickets, policy);
      assert.equal((await all.execute(new GetAllTicketsQuery(listStaff, filter()))).total, 26);
      assert.equal((await all.execute(new GetAllTicketsQuery(listStaff, filter({ parcelId: listIds.parcelB })))).total, 1);
      assert.equal((await all.execute(new GetAllTicketsQuery(listStaff, filter({ status: TicketStatus.CLOSED })))).total, 0);
      assert.equal((await all.execute(new GetAllTicketsQuery(listStaff, filter({ projectId: listIds.project2 })))).total, 0);
      assert.equal((await all.execute(new GetAllTicketsQuery(listOwner, filter()))).total, 25);
      assert.equal((await all.execute(new GetAllTicketsQuery(listOther, filter()))).total, 1);
    });

    it('carry the place and the length of a conversation, not the conversation nor sensitive owner data', async () => {
      const [first] = (await new GetAllTicketsHandler(tickets, policy).execute(new GetAllTicketsQuery(listStaff, filter()))).items;
      assert.equal(first.messageCount, 1);
      assert.ok(first.ownership?.parcel?.name);
      assert.ok(first.ownership?.owner?.name);
      assert.equal(first.messages, undefined);
      assert.deepEqual(loaded(first.ownership?.owner), ['id', 'name']);
      assert.deepEqual(loaded(first.ownership?.parcel), ['id', 'name']);
    });

    it('take the same number of queries for a page of 2 as for a page of 25', async () => {
      const all = new GetAllTicketsHandler(tickets, policy);
      const measure = async (limit: number) => {
        counter.count = 0;
        await all.execute(new GetAllTicketsQuery(listStaff, filter({ limit })));
        return counter.count;
      };
      const [small, large] = [await measure(2), await measure(25)];
      assert.equal(small, large);
      assert.ok(large <= 4, `a page of tickets takes ${large} queries`);
    });

    it('open to their owner and to staff, and not to another owner', async () => {
      const [{ id }] = (await new GetOwnerTicketsHandler(tickets, policy).execute(new GetOwnerTicketsQuery(listOwner, filter()))).items;
      const get = (actor: Principal) => new GetTicketHandler(tickets, access).execute(new GetTicketQuery(actor, id));
      assert.equal((await get(listOwner)).id, id);
      assert.equal((await get(listStaff)).id, id);
      await assert.rejects(get(listOther), TicketNotFoundError);
    });
  });

  describe('concurrency', () => {
    it('a message is never committed after the close, and nothing deadlocks (10 rounds of 12 writers and a closer)', async () => {
      // Commit order is only known to PostgreSQL with `track_commit_timestamp = on`; without it the order of commits
      // is not checked (everything else is). Transaction ids would not do: they are taken when a lock is asked for.
      const commitTimestamps = (await rows<{ on: boolean }>(`SELECT current_setting('track_commit_timestamp') = 'on' AS on`))[0].on;
      let fulfilled = 0;
      let rejected = 0;
      for (let round = 0; round < 10; round++) {
        const ticket = await create(ownerP, { content: `round ${round}` });
        const attempts: Promise<unknown>[] = Array.from({ length: 12 }, (_, i) => send(i % 2 ? staffP : ownerP, ticket.id, `w${i}`));
        attempts.splice((round * 5) % 13, 0, close(staffP, ticket.id));
        const results = await Promise.allSettled(attempts);

        for (const result of results) {
          if (result.status === 'fulfilled') fulfilled++;
          else {
            rejected++;
            assert.ok(result.reason instanceof TicketClosedError, `only "closed" may stop a message, got: ${String(result.reason)}`);
          }
        }
        const [stored] = await rows<{ status: string; closed_at: Date | null }>(`SELECT status, closed_at FROM tickets WHERE id = $1`, [ticket.id]);
        assert.equal(stored.status, 'CLOSED');
        assert.ok(stored.closed_at);
        if (commitTimestamps) {
          // The row of a closed ticket was last written by the transaction that closed it, so its xmin is that one.
          const late = await rows<{ id: string }>(
            `SELECT m.id FROM ticket_messages m JOIN tickets t ON t.id = m.ticket_id
             WHERE t.id = $1 AND pg_xact_commit_timestamp(m.xmin) > pg_xact_commit_timestamp(t.xmin)`,
            [ticket.id],
          );
          assert.deepEqual(late, [], 'no message was committed after the transaction that closed the ticket');
        }
        const written = await countOf(`SELECT count(*) AS n FROM ticket_messages WHERE ticket_id = $1`, [ticket.id]);
        assert.equal(
          written,
          1 + results.filter((r, i) => r.status === 'fulfilled' && i !== (round * 5) % 13).length,
          'every message that was accepted is stored, every refused one is not',
        );
      }
      assert.equal(fulfilled + rejected, 10 * 13);
    });

    it('two staff members deciding on the same status: one wins, the other is told the transition is invalid', async () => {
      for (let round = 0; round < 5; round++) {
        const ticket = await create(ownerP);
        const results = await Promise.allSettled([
          change(staffP, ticket.id, TicketStatus.RESOLVED),
          change(staffP, ticket.id, TicketStatus.RESOLVED),
        ]);
        assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1);
        const lost = results.find((r) => r.status === 'rejected') as PromiseRejectedResult;
        assert.ok(lost.reason instanceof InvalidTicketTransitionError);
      }
    });

    it('two staff members closing at once: one closes, the other is told it is closed; closed_at is set once', async () => {
      for (let round = 0; round < 5; round++) {
        const ticket = await create(ownerP);
        const results = await Promise.allSettled([close(staffP, ticket.id), close(staffP, ticket.id)]);
        assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1);
        assert.ok((results.find((r) => r.status === 'rejected') as PromiseRejectedResult).reason instanceof TicketClosedError);
        assert.equal(
          await countOf(`SELECT count(*) AS n FROM tickets WHERE id = $1 AND status = 'CLOSED' AND closed_at IS NOT NULL`, [ticket.id]),
          1,
        );
      }
    });

    it('a ticket that was closed stays exactly as it was, whatever is tried afterwards', async () => {
      const ticket = await create(ownerP);
      await close(staffP, ticket.id);
      const [before] = await rows<{ status: string; closed_at: Date; updated_at: Date }>(
        `SELECT status, closed_at, updated_at FROM tickets WHERE id = $1`,
        [ticket.id],
      );
      await assert.rejects(change(staffP, ticket.id, TicketStatus.IN_PROGRESS), TicketClosedError);
      await assert.rejects(close(staffP, ticket.id), TicketClosedError);
      await assert.rejects(send(ownerP, ticket.id), TicketClosedError);
      const [after] = await rows<{ status: string; closed_at: Date; updated_at: Date }>(
        `SELECT status, closed_at, updated_at FROM tickets WHERE id = $1`,
        [ticket.id],
      );
      assert.deepEqual(after, before);
    });
  });
});
