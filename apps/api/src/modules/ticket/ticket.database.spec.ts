import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { Client, Pool, type PoolClient } from 'pg';
import { TicketStatus } from '@/common/enums/ticket-status.enum';
import { generateTrackingCode } from './utils/tracking-code';
import { databaseConfig, databaseEnabled, databaseSkipReason, makeIds, seedWorld, tag, uid } from './testing/database.fixture';
import { canTransition } from './ticket-status.rules';

/**
 * Runs against a real PostgreSQL that has every migration applied (including Tickets). It checks what only the
 * database can guarantee: constraints, guard triggers, locking and the audit trail. Skipped unless the `DATABASE_*`
 * variables of `data-source.ts` are set. The role needs to be allowed `session_replication_role` (a superuser): the
 * fixtures insert parcels and documents without building regions, boundaries and files around them. The spec only
 * adds rows with fresh ids; nothing is cleaned up, so use a scratch database.
 */
const config = databaseConfig;
const id = uid;

interface Expected {
  /** The `DETAIL` a guard trigger raises, e.g. `TICKET_CLOSED`. */
  detail?: string;
  /** SQLSTATE: 23503 foreign key, 23505 unique, 23514 check, 40P01 deadlock. */
  code?: string;
  constraint?: string;
}

async function rejects(work: Promise<unknown>, expected: Expected): Promise<void> {
  try {
    await work;
  } catch (error) {
    const e = error as { code?: string; detail?: string; constraint?: string; message?: string };
    if (expected.detail !== undefined) assert.equal(e.detail, expected.detail, `unexpected error: ${e.message}`);
    if (expected.code !== undefined) assert.equal(e.code, expected.code, `unexpected error: ${e.message}`);
    if (expected.constraint !== undefined) assert.equal(e.constraint, expected.constraint, `unexpected error: ${e.message}`);
    return;
  }
  assert.fail(`expected the database to refuse it (${JSON.stringify(expected)})`);
}

/** Gives manually managed connections back clean, whatever the test did to their transaction. */
const release = async (...clients: PoolClient[]): Promise<void> => {
  for (const client of clients) {
    await client.query('ROLLBACK').catch(() => undefined);
    client.release();
  }
};

const pending = (promise: Promise<unknown>): Promise<'pending' | 'settled'> =>
  Promise.race([
    promise.then(
      () => 'settled' as const,
      () => 'settled' as const,
    ),
    new Promise<'pending'>((r) => setTimeout(() => r('pending'), 400)),
  ]);

describe('tickets in the database', { skip: !databaseEnabled && databaseSkipReason }, () => {
  let pool: Pool;

  const ids = makeIds();
  const { project1, project2, ownerUser, staffUser, parcelA, parcelB, owner1, owner2, doc } = ids;

  /** Runs `work` in a transaction on behalf of `user` (what `app.user_id` carries in the application). */
  async function acting<T>(user: string | null, work: (c: PoolClient) => Promise<T>): Promise<T> {
    const c = await pool.connect();
    try {
      await c.query('BEGIN');
      await c.query(`SELECT set_config('app.user_id', $1, true)`, [user ?? '']);
      const result = await work(c);
      await c.query('COMMIT');
      return result;
    } catch (error) {
      await c.query('ROLLBACK');
      throw error;
    } finally {
      c.release();
    }
  }

  const newTicket = (
    c: PoolClient,
    over: { project?: string; parcel?: string; owner?: string; status?: string; closedAt?: string | null; trackingCode?: string } = {},
  ) =>
    c
      .query<{ id: string }>(
        `INSERT INTO tickets (project_id, parcel_id, owner_id, subject, status, closed_at, tracking_code)
         VALUES ($1, $2, $3, 'TECHNICAL_SUPPORT', $4, $5, $6) RETURNING id`,
        [
          over.project ?? project1,
          over.parcel ?? parcelA,
          over.owner ?? owner1,
          over.status ?? 'OPEN',
          over.closedAt ?? null,
          over.trackingCode ?? generateTrackingCode(),
        ],
      )
      .then((r) => r.rows[0].id);
  const ticket = (over?: Parameters<typeof newTicket>[1]) => acting(ownerUser, (c) => newTicket(c, over));
  const message = (c: PoolClient, ticketId: string, sender: string, content = 'hello') =>
    c
      .query<{ id: string }>(`INSERT INTO ticket_messages (ticket_id, sender_id, content) VALUES ($1, $2, $3) RETURNING id`, [
        ticketId,
        sender,
        content,
      ])
      .then((r) => r.rows[0].id);
  const attach = (c: PoolClient, messageId: string, documentId: string) =>
    c.query(`INSERT INTO ticket_message_documents (message_id, document_id) VALUES ($1, $2)`, [messageId, documentId]);
  const setStatus = (c: PoolClient, ticketId: string, status: string) =>
    c.query(
      `UPDATE tickets SET status = $2::ticket_status, closed_at = CASE WHEN $2::ticket_status = 'CLOSED' THEN now() ELSE NULL END WHERE id = $1`,
      [ticketId, status],
    );
  const statusOf = (ticketId: string) =>
    pool
      .query<{ status: string; closed_at: Date | null; tracking_code: string }>(
        `SELECT status, closed_at, tracking_code FROM tickets WHERE id = $1`,
        [ticketId],
      )
      .then((r) => r.rows[0]);

  before(async () => {
    pool = new Pool({ ...config, max: 30 });
    await seedWorld(pool, ids);
  });

  after(async () => {
    await pool?.end();
  });

  describe('ticket', () => {
    it('is created OPEN, for a parcel in its project, and records who created it', async () => {
      const ticketId = await ticket();
      const row = await pool.query(`SELECT status, closed_at, created_by FROM tickets WHERE id = $1`, [ticketId]);
      assert.deepEqual(row.rows[0], { status: 'OPEN', closed_at: null, created_by: ownerUser });
    });

    it('preserves leading zeroes and rejects concurrent duplicate tracking codes', async () => {
      let trackingCode = generateTrackingCode();
      while (!trackingCode.startsWith('0')) trackingCode = generateTrackingCode();
      const outcomes = await Promise.allSettled([
        ticket({ trackingCode }),
        ticket({ trackingCode }),
      ]);
      assert.equal(outcomes.filter(({ status }) => status === 'fulfilled').length, 1);
      const rejected = outcomes.find(({ status }) => status === 'rejected');
      assert.ok(rejected && rejected.status === 'rejected');
      assert.equal((rejected.reason as { code?: string }).code, '23505');
      assert.equal((rejected.reason as { constraint?: string }).constraint, 'uq_tickets__tracking_code');

      const saved = await pool.query<{ tracking_code: string }>(
        `SELECT tracking_code FROM tickets WHERE tracking_code = $1`,
        [trackingCode],
      );
      assert.equal(saved.rows[0].tracking_code, trackingCode);
      assert.match(saved.rows[0].tracking_code, /^\d{8}$/);
    });

    it('rejects tracking codes that are not eight digits', async () => {
      await rejects(ticket({ trackingCode: 'notdigits' }), {
        code: '23514',
        constraint: 'ck_tickets__tracking_code_format',
      });
    });

    it('does not allow a tracking code to change after creation', async () => {
      const ticketId = await ticket();
      await rejects(
        pool.query(`UPDATE tickets SET tracking_code = '00482719' WHERE id = $1`, [ticketId]),
        { detail: 'TICKET_TRACKING_CODE_IMMUTABLE' },
      );
    });

    it("cannot name a project other than the parcel's", async () => {
      await rejects(
        acting(ownerUser, (c) => newTicket(c, { project: project2 })),
        { detail: 'PROJECT_MISMATCH' },
      );
    });

    it('needs a share: the owner must hold the parcel', async () => {
      await rejects(
        acting(ownerUser, (c) => newTicket(c, { parcel: parcelB, owner: owner1 })),
        {
          code: '23503',
          constraint: 'fk_tickets__parcel_id_owner_id__parcel_ownerships',
        },
      );
    });

    it('rejects an unknown subject and a status other than OPEN at creation', async () => {
      await rejects(
        pool.query(`INSERT INTO tickets (project_id, parcel_id, owner_id, subject) VALUES ($1, $2, $3, 'NOPE')`, [project1, parcelA, owner1]),
        { code: '22P02' },
      );
      await rejects(
        acting(ownerUser, (c) => newTicket(c, { status: 'IN_PROGRESS' })),
        { detail: 'TICKET_MUST_START_OPEN' },
      );
    });

    it('has closed_at exactly when it is CLOSED', async () => {
      const ticketId = await ticket();
      const { tracking_code: trackingCode } = await statusOf(ticketId);
      await rejects(pool.query(`UPDATE tickets SET closed_at = now() WHERE id = $1`, [ticketId]), { constraint: 'ck_tickets__closed_at_iff_closed' });
      await rejects(pool.query(`UPDATE tickets SET status = 'CLOSED' WHERE id = $1`, [ticketId]), { constraint: 'ck_tickets__closed_at_iff_closed' });
      await acting(staffUser, (c) => setStatus(c, ticketId, 'CLOSED'));
      assert.ok((await statusOf(ticketId)).closed_at instanceof Date);
      assert.equal((await statusOf(ticketId)).tracking_code, trackingCode);
    });

    it('follows exactly the transitions of the TypeScript rules (all 25 pairs)', async () => {
      const route: Record<string, string[]> = {
        OPEN: [],
        IN_PROGRESS: ['IN_PROGRESS'],
        WAITING_FOR_OWNER: ['WAITING_FOR_OWNER'],
        RESOLVED: ['RESOLVED'],
        CLOSED: ['CLOSED'],
      };
      for (const from of Object.values(TicketStatus)) {
        for (const to of Object.values(TicketStatus)) {
          const ticketId = await ticket();
          for (const step of route[from]) await acting(staffUser, (c) => setStatus(c, ticketId, step));
          const attempt = acting(staffUser, (c) => setStatus(c, ticketId, to));
          if (from === to && from !== 'CLOSED') {
            await attempt; // not a transition: the database does not care (the command refuses it)
          } else if (from === TicketStatus.CLOSED) {
            await rejects(attempt, { detail: 'TICKET_CLOSED' });
          } else if (canTransition(from, to)) {
            await attempt;
            assert.equal((await statusOf(ticketId)).status, to, `${from} -> ${to}`);
          } else {
            await rejects(attempt, { detail: 'INVALID_TICKET_TRANSITION' });
            assert.equal((await statusOf(ticketId)).status, from, `${from} -> ${to} must not change anything`);
          }
        }
      }
    });

    it('is frozen once closed, and never deleted', async () => {
      const ticketId = await ticket();
      await acting(staffUser, (c) => setStatus(c, ticketId, 'CLOSED'));
      await rejects(pool.query(`UPDATE tickets SET updated_at = now() WHERE id = $1`, [ticketId]), { detail: 'TICKET_CLOSED' });
      await rejects(pool.query(`UPDATE tickets SET subject = 'OTHER' WHERE id = $1`, [ticketId]), { detail: 'TICKET_CLOSED' });
      await rejects(pool.query(`DELETE FROM tickets WHERE id = $1`, [ticketId]), { detail: 'TICKET_NOT_DELETABLE' });
    });

    it('keeps its project, share and subject', async () => {
      const ticketId = await ticket();
      await rejects(pool.query(`UPDATE tickets SET subject = 'OTHER' WHERE id = $1`, [ticketId]), { detail: 'TICKET_IMMUTABLE' });
      await rejects(pool.query(`UPDATE tickets SET owner_id = $2 WHERE id = $1`, [ticketId, owner2]), { detail: 'TICKET_IMMUTABLE' });
      await rejects(pool.query(`UPDATE tickets SET project_id = $2 WHERE id = $1`, [ticketId, project2]), { detail: 'TICKET_IMMUTABLE' });
    });

    it('makes its share undeletable while it exists', async () => {
      await ticket();
      await rejects(pool.query(`DELETE FROM parcel_ownerships WHERE parcel_id = $1 AND owner_id = $2`, [parcelA, owner1]), { code: '23503' });
    });
  });

  describe('messages', () => {
    it('are stored with the sender and the creator, and the first one is the request', async () => {
      const ticketId = await ticket();
      const messageId = await acting(staffUser, (c) => message(c, ticketId, staffUser, 'we are looking into it'));
      const row = await pool.query(`SELECT sender_id, created_by FROM ticket_messages WHERE id = $1`, [messageId]);
      assert.deepEqual(row.rows[0], { sender_id: staffUser, created_by: staffUser });
    });

    it('cannot be empty or whitespace only', async () => {
      const ticketId = await ticket();
      for (const content of ['', '   ', ' \n\t \r\n ']) {
        await rejects(
          acting(ownerUser, (c) => message(c, ticketId, ownerUser, content)),
          { constraint: 'ck_ticket_messages__content_not_blank' },
        );
      }
      await acting(ownerUser, (c) => message(c, ticketId, ownerUser, ' x '));
    });

    it('are never edited or deleted', async () => {
      const ticketId = await ticket();
      const messageId = await acting(ownerUser, (c) => message(c, ticketId, ownerUser));
      await rejects(pool.query(`UPDATE ticket_messages SET content = 'changed' WHERE id = $1`, [messageId]), { detail: 'TICKET_MESSAGE_IMMUTABLE' });
      await rejects(pool.query(`DELETE FROM ticket_messages WHERE id = $1`, [messageId]), { detail: 'TICKET_MESSAGE_IMMUTABLE' });
    });

    it('are refused by a closed ticket', async () => {
      const ticketId = await ticket();
      await acting(staffUser, (c) => setStatus(c, ticketId, 'CLOSED'));
      await rejects(
        acting(ownerUser, (c) => message(c, ticketId, ownerUser)),
        { detail: 'TICKET_CLOSED' },
      );
      await rejects(
        acting(staffUser, (c) => message(c, ticketId, staffUser)),
        { detail: 'TICKET_CLOSED' },
      );
    });
  });

  describe('attachments', () => {
    it("link a document the sender uploaded for the ticket's project, parcel and owner", async () => {
      const ticketId = await ticket();
      const mine = await acting(ownerUser, async (c) => {
        const messageId = await message(c, ticketId, ownerUser);
        await attach(c, messageId, doc.ownerUpload);
        return messageId;
      });
      const staffs = await acting(staffUser, async (c) => {
        const messageId = await message(c, ticketId, staffUser);
        await attach(c, messageId, doc.staffUpload);
        return messageId;
      });
      assert.notEqual(mine, staffs);
      // a document may be attached to several messages, but only once to the same one
      await acting(ownerUser, async (c) => {
        const again = await message(c, ticketId, ownerUser, 'again');
        await attach(c, again, doc.ownerUpload);
      });
      await rejects(
        acting(ownerUser, (c) => attach(c, mine, doc.ownerUpload)),
        { code: '23505', constraint: 'uq_ticket_message_documents__message_id_document_id' },
      );
    });

    it('refuse a document uploaded by somebody else, or by nobody', async () => {
      const ticketId = await ticket();
      const ownersMessage = await acting(ownerUser, (c) => message(c, ticketId, ownerUser));
      await rejects(
        acting(ownerUser, (c) => attach(c, ownersMessage, doc.staffUpload)),
        { detail: 'TICKET_DOCUMENT_UPLOADER_MISMATCH' },
      );
      await rejects(
        acting(ownerUser, (c) => attach(c, ownersMessage, doc.noCreator)),
        { detail: 'TICKET_DOCUMENT_UPLOADER_MISMATCH' },
      );
    });

    it('refuse a document of another parcel or owner, and a deleted or unknown one', async () => {
      const ticketId = await ticket();
      const messageId = await acting(ownerUser, (c) => message(c, ticketId, ownerUser));
      await rejects(
        acting(ownerUser, (c) => attach(c, messageId, doc.otherParcel)),
        { detail: 'TICKET_DOCUMENT_MISMATCH' },
      );
      await rejects(
        acting(ownerUser, (c) => attach(c, messageId, doc.deleted)),
        { detail: 'TICKET_DOCUMENT_DELETED' },
      );
      await rejects(
        acting(ownerUser, (c) => attach(c, messageId, id())),
        { code: '23503' },
      );
    });

    it('are never changed', async () => {
      const ticketId = await ticket();
      const messageId = await acting(ownerUser, async (c) => {
        const m = await message(c, ticketId, ownerUser);
        await attach(c, m, doc.ownerUpload);
        return m;
      });
      await rejects(pool.query(`DELETE FROM ticket_message_documents WHERE message_id = $1`, [messageId]), { detail: 'TICKET_ATTACHMENT_IMMUTABLE' });
      await rejects(pool.query(`UPDATE ticket_message_documents SET document_id = $2 WHERE message_id = $1`, [messageId, doc.staffUpload]), {
        detail: 'TICKET_ATTACHMENT_IMMUTABLE',
      });
    });

    it('roll back with their message when one of them is refused (one transaction)', async () => {
      const ticketId = await ticket();
      let messageId = '';
      await rejects(
        acting(ownerUser, async (c) => {
          messageId = await message(c, ticketId, ownerUser, 'with attachments');
          await attach(c, messageId, doc.ownerUpload);
          await attach(c, messageId, doc.otherParcel);
        }),
        { detail: 'TICKET_DOCUMENT_MISMATCH' },
      );
      const left = await pool.query(
        `SELECT (SELECT count(*) FROM ticket_messages WHERE id = $1) AS m, (SELECT count(*) FROM ticket_message_documents WHERE message_id = $1) AS d`,
        [messageId],
      );
      assert.deepEqual(left.rows[0], { m: '0', d: '0' });
    });
  });

  describe('audit trail', () => {
    it('records tickets with their project, and messages without their text', async () => {
      const ticketId = await ticket();
      const secret = `private-${tag()}`;
      const messageId = await acting(ownerUser, async (c) => {
        const m = await message(c, ticketId, ownerUser, secret);
        await attach(c, m, doc.ownerUpload);
        return m;
      });
      const logs = await pool.query<{ table_name: string; project_id: string | null; actor_id: string | null; changes: Record<string, unknown> }>(
        `SELECT table_name, project_id, actor_id, changes FROM audit_logs
         WHERE (table_name = 'tickets' AND record_id = $1) OR (table_name = 'ticket_messages' AND record_id = $2) OR table_name = 'ticket_message_documents' AND changes->'message_id'->>'new' = $2`,
        [ticketId, messageId],
      );
      const byTable = Object.fromEntries(logs.rows.map((r) => [r.table_name, r]));
      assert.equal(byTable.tickets.project_id, project1);
      assert.equal(byTable.tickets.actor_id, ownerUser);
      assert.equal(byTable.ticket_messages.project_id, project1);
      assert.equal(JSON.stringify(byTable.ticket_messages.changes).includes(secret), false, 'the text of a message is not copied into the log');
      assert.ok(byTable.ticket_message_documents);
    });
  });

  describe('concurrency', () => {
    it("a message cannot be committed after the ticket was closed, even without the application's lock", async () => {
      const ticketId = await ticket();
      const closer = await pool.connect();
      const writer = await pool.connect();
      try {
        await closer.query('BEGIN');
        await setStatus(closer, ticketId, 'CLOSED'); // closing, not yet committed
        await writer.query('BEGIN');
        const insert = message(writer, ticketId, ownerUser); // must wait for the closer, not slip in
        assert.equal(await pending(insert), 'pending');
        await closer.query('COMMIT');
        await rejects(insert, { detail: 'TICKET_CLOSED' });
        await writer.query('ROLLBACK');
      } finally {
        await release(closer, writer);
      }
      assert.equal((await pool.query(`SELECT count(*)::int AS n FROM ticket_messages WHERE ticket_id = $1`, [ticketId])).rows[0].n, 0);
    });

    it('closing waits for a message being written and then wins; the message stays', async () => {
      const ticketId = await ticket();
      const sender = await pool.connect();
      const closer = await pool.connect();
      try {
        await sender.query('BEGIN');
        await sender.query(`SELECT 1 FROM tickets WHERE id = $1 FOR UPDATE`, [ticketId]); // what the commands do first
        await message(sender, ticketId, ownerUser, 'last words');
        await closer.query('BEGIN');
        const closing = setStatus(closer, ticketId, 'CLOSED');
        assert.equal(await pending(closing), 'pending');
        await sender.query('COMMIT');
        await closing;
        await closer.query('COMMIT');
      } finally {
        await release(sender, closer);
      }
      assert.equal((await statusOf(ticketId)).status, 'CLOSED');
      assert.equal((await pool.query(`SELECT count(*)::int AS n FROM ticket_messages WHERE ticket_id = $1`, [ticketId])).rows[0].n, 1);
    });

    it('a status change decided on a stale status is refused after waiting for the lock', async () => {
      const ticketId = await ticket();
      const first = await pool.connect();
      const second = await pool.connect();
      try {
        await first.query('BEGIN');
        await first.query(`SELECT 1 FROM tickets WHERE id = $1 FOR UPDATE`, [ticketId]);
        await second.query('BEGIN');
        // second read OPEN before first locked it, and now wants OPEN -> IN_PROGRESS
        const stale = second.query(`UPDATE tickets SET status = 'IN_PROGRESS' WHERE id = $1`, [ticketId]);
        assert.equal(await pending(stale), 'pending');
        await setStatus(first, ticketId, 'RESOLVED');
        await first.query('COMMIT');
        await rejects(stale, { detail: 'INVALID_TICKET_TRANSITION' }); // RESOLVED -> IN_PROGRESS
        await second.query('ROLLBACK');
      } finally {
        await release(first, second);
      }
      assert.equal((await statusOf(ticketId)).status, 'RESOLVED');
    });

    it('many messages at once all succeed when each takes the ticket lock first (no deadlock)', async () => {
      const ticketId = await ticket();
      const results = await Promise.allSettled(
        Array.from({ length: 20 }, (_, i) =>
          acting(i % 2 ? staffUser : ownerUser, async (c) => {
            await c.query(`SELECT 1 FROM tickets WHERE id = $1 FOR UPDATE`, [ticketId]);
            await message(c, ticketId, i % 2 ? staffUser : ownerUser, `message ${i}`);
            await c.query(`UPDATE tickets SET updated_at = now() WHERE id = $1`, [ticketId]);
          }),
        ),
      );
      assert.deepEqual(
        results.filter((r) => r.status === 'rejected'),
        [],
      );
      assert.equal((await pool.query(`SELECT count(*)::int AS n FROM ticket_messages WHERE ticket_id = $1`, [ticketId])).rows[0].n, 20);
    });

    it('without that lock, two writers that also touch the ticket deadlock: the commands must lock first', async () => {
      const ticketId = await ticket();
      const a = new Client(config);
      const b = new Client(config);
      await Promise.all([a.connect(), b.connect()]);
      try {
        await Promise.all([a.query('BEGIN'), b.query('BEGIN')]);
        await Promise.all(
          [a, b].map((c) => c.query(`INSERT INTO ticket_messages (ticket_id, sender_id, content) VALUES ($1, $2, 'x')`, [ticketId, ownerUser])),
        );
        const outcomes = await Promise.allSettled(
          [a, b]
            .map((c) => c.query(`UPDATE tickets SET updated_at = now() WHERE id = $1`, [ticketId]))
            .map((p, i) => p.then(() => (i === 0 ? a : b).query('COMMIT'))),
        );
        assert.ok(
          outcomes.some((o) => o.status === 'rejected' && (o.reason as { code?: string }).code === '40P01'),
          'expected PostgreSQL to detect a deadlock',
        );
      } finally {
        await Promise.allSettled([a.query('ROLLBACK'), b.query('ROLLBACK')]);
        await Promise.all([a.end(), b.end()]);
      }
    });
  });
});
