import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { TicketStatus } from '@/common/enums/ticket-status.enum';
import type { Principal } from '../../auth/auth.types';
import { PermissionDeniedError } from '../../auth/errors/permission-denied.error';
import { TicketClosedError, TicketDocumentNotAttachableError, TicketMessageEmptyError, TicketNotFoundError } from '../errors';
import { DOC, OWNER_USER, STAFF_USER, otherOwnerPrincipal, ownerPrincipal, staff, stranger, ticketRow, viewer, world } from '../testing/ticket.fixture';
import { SendTicketMessageCommand, type SendTicketMessageInput } from './send-ticket-message.command';
import { SendTicketMessageHandler } from './send-ticket-message.handler';

const handler = (w: ReturnType<typeof world>) => new SendTicketMessageHandler(w.dataSource, w.tickets as never, w.messages as never, w.access, w.attachments);
const send = (w: ReturnType<typeof world>, actor: Principal, input: Partial<SendTicketMessageInput> = {}, id = 'ticket-1') =>
  handler(w).execute(new SendTicketMessageCommand(actor, id, { content: ' Here is more detail ', documentIds: [], ...input }));
const open = () => world({ tickets: [ticketRow()] });

describe('SendTicketMessageHandler', () => {
  it('lets the owner of the ticket write, under the ticket lock, and records the activity', async () => {
    const w = open();
    const message = await send(w, ownerPrincipal);
    assert.equal(message.senderId, OWNER_USER);
    assert.equal(message.fromOwner, true);
    assert.equal(message.content, 'Here is more detail');
    assert.equal(message.ticketId, 'ticket-1');
    assert.deepEqual(w.log, ['begin', 'lock', 'save-message', 'touch', 'commit']);
    assert.deepEqual(w.state.touched, ['ticket-1']);
  });

  it('lets staff who may answer tickets write, whoever the owner is', async () => {
    const w = open();
    const message = await send(w, staff);
    assert.equal(message.senderId, STAFF_USER);
    assert.equal(message.fromOwner, false);
    assert.equal(w.state.messages.length, 1);
  });

  it('lets several staff members take part in one ticket', async () => {
    const w = open();
    await send(w, staff, { content: 'first' });
    await send(w, staff, { content: 'second' });
    assert.equal(w.state.messages.length, 2);
  });

  it('attaches what the sender uploaded: the owner their documents, staff theirs for that owner', async () => {
    const w = open();
    const fromOwner = await send(w, ownerPrincipal, { documentIds: [DOC.ownerUpload] });
    const fromStaff = await send(w, staff, { documentIds: [DOC.staffUpload] });
    assert.deepEqual(fromOwner.attachments?.map((a) => a.documentId), [DOC.ownerUpload]);
    assert.deepEqual(fromStaff.attachments?.map((a) => a.documentId), [DOC.staffUpload]);
  });

  it('refuses a document somebody else uploaded, whichever side the sender is on', async () => {
    for (const [actor, documentId] of [[ownerPrincipal, DOC.staffUpload], [staff, DOC.ownerUpload]] as const) {
      const w = open();
      await assert.rejects(send(w, actor, { documentIds: [documentId] }), TicketDocumentNotAttachableError);
      assert.equal(w.state.messages.length, 0);
    }
  });

  it('refuses documents of another parcel or owner, deleted or unknown ones', async () => {
    for (const documentId of [DOC.otherParcel, DOC.otherOwner, DOC.deleted, DOC.unknown]) {
      const w = open();
      await assert.rejects(send(w, ownerPrincipal, { documentIds: [documentId] }), TicketDocumentNotAttachableError);
      assert.equal(w.log.at(-1), 'rollback');
    }
  });

  it('refuses a message once the ticket is closed, to everybody who may see it', async () => {
    for (const actor of [ownerPrincipal, staff]) {
      const w = world({ tickets: [ticketRow({ status: TicketStatus.CLOSED, closedAt: new Date() })] });
      await assert.rejects(send(w, actor), TicketClosedError);
      assert.equal(w.state.messages.length, 0);
    }
  });

  it('lets the owner answer while the ticket waits for them', async () => {
    const w = world({ tickets: [ticketRow({ status: TicketStatus.WAITING_FOR_OWNER })] });
    await send(w, ownerPrincipal);
    assert.equal(w.state.messages.length, 1);
    assert.equal(w.state.tickets.get('ticket-1')?.status, TicketStatus.WAITING_FOR_OWNER, 'writing does not move the status');
  });

  it('hides the ticket from another owner and from strangers, and refuses a viewer who may read but not answer', async () => {
    for (const [actor, error] of [[otherOwnerPrincipal, TicketNotFoundError], [stranger, TicketNotFoundError], [viewer, PermissionDeniedError]] as const) {
      const w = open();
      await assert.rejects(send(w, actor), error);
      assert.equal(w.state.messages.length, 0);
    }
  });

  it('says a ticket that does not exist does not exist', async () => {
    await assert.rejects(send(open(), ownerPrincipal, {}, 'nope'), TicketNotFoundError);
  });

  it('refuses an empty message before opening a transaction', async () => {
    const w = open();
    for (const content of ['', '  \n ']) await assert.rejects(send(w, ownerPrincipal, { content }), TicketMessageEmptyError);
    assert.deepEqual(w.log, []);
  });

  it('commits neither the message nor its attachments when one write fails', async () => {
    for (const failOn of ['message', 'attach'] as const) {
      const w = world({ tickets: [ticketRow()], failOn });
      await assert.rejects(send(w, ownerPrincipal, { documentIds: [DOC.ownerUpload] }), /database is down/);
      assert.deepEqual([w.state.messages.length, w.state.links.length, w.state.touched.length], [0, 0, 0]);
    }
  });
});
