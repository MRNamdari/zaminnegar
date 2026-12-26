import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { TicketStatus } from '@/common/enums/ticket-status.enum';
import type { Principal } from '../../auth/auth.types';
import { PermissionDeniedError } from '../../auth/errors/permission-denied.error';
import { InvalidTicketTransitionError, TicketClosedError, TicketNotFoundError } from '../errors';
import { canTransition } from '../ticket-status.rules';
import { otherOwnerPrincipal, ownerPrincipal, staff, stranger, ticketRow, viewer, world } from '../testing/ticket.fixture';
import { ChangeTicketStatusCommand } from './change-ticket-status.command';
import { ChangeTicketStatusHandler, CloseTicketHandler } from './change-ticket-status.handler';
import { CloseTicketCommand } from './close-ticket.command';
import { SendTicketMessageCommand } from './send-ticket-message.command';
import { SendTicketMessageHandler } from './send-ticket-message.handler';

type Actor = Principal;
const change = (w: ReturnType<typeof world>, actor: Actor, status: TicketStatus, id = 'ticket-1') =>
  new ChangeTicketStatusHandler(w.workflow).execute(new ChangeTicketStatusCommand(actor, id, status));
const close = (w: ReturnType<typeof world>, actor: Actor, id = 'ticket-1') =>
  new CloseTicketHandler(w.workflow).execute(new CloseTicketCommand(actor, id));
const ticketIn = (status: TicketStatus) => world({ tickets: [ticketRow({ status, closedAt: status === TicketStatus.CLOSED ? new Date(0) : null })] });
const stored = (w: ReturnType<typeof world>) => w.state.tickets.get('ticket-1') as { status: TicketStatus; closedAt: Date | null };

describe('ChangeTicketStatusHandler', () => {
  it('moves a ticket exactly along the allowed transitions (all 25 pairs)', async () => {
    for (const from of Object.values(TicketStatus)) {
      for (const to of Object.values(TicketStatus)) {
        const w = ticketIn(from);
        const attempt = change(w, staff, to);
        if (from === TicketStatus.CLOSED) {
          await assert.rejects(attempt, TicketClosedError, `${from} -> ${to}`);
        } else if (canTransition(from, to)) {
          await attempt;
          assert.equal(stored(w).status, to, `${from} -> ${to}`);
          assert.equal(stored(w).closedAt instanceof Date, to === TicketStatus.CLOSED, `closed_at after ${from} -> ${to}`);
        } else {
          await assert.rejects(attempt, InvalidTicketTransitionError, `${from} -> ${to}`);
          assert.equal(stored(w).status, from, `${from} -> ${to} changes nothing`);
        }
      }
    }
  });

  it('decides on the locked ticket', async () => {
    const w = ticketIn(TicketStatus.OPEN);
    await change(w, staff, TicketStatus.IN_PROGRESS);
    assert.deepEqual(w.log, ['begin', 'lock', 'save-ticket', 'commit']);
  });

  it('is for staff: not for the owner of the ticket, nor a viewer; others are told it does not exist', async () => {
    for (const [actor, error] of [
      [ownerPrincipal, PermissionDeniedError],
      [viewer, PermissionDeniedError],
      [otherOwnerPrincipal, TicketNotFoundError],
      [stranger, TicketNotFoundError],
    ] as const) {
      const w = ticketIn(TicketStatus.OPEN);
      await assert.rejects(change(w, actor, TicketStatus.IN_PROGRESS), error);
      assert.equal(stored(w).status, TicketStatus.OPEN);
    }
  });

  it('says a ticket that does not exist does not exist', async () => {
    await assert.rejects(change(ticketIn(TicketStatus.OPEN), staff, TicketStatus.RESOLVED, 'nope'), TicketNotFoundError);
  });
});

describe('CloseTicketHandler', () => {
  it('closes from any open status, sets closed_at and nothing else about the conversation', async () => {
    for (const from of [TicketStatus.OPEN, TicketStatus.IN_PROGRESS, TicketStatus.WAITING_FOR_OWNER, TicketStatus.RESOLVED]) {
      const w = ticketIn(from);
      const ticket = await close(w, staff);
      assert.equal(ticket.status, TicketStatus.CLOSED);
      assert.ok(ticket.closedAt instanceof Date);
      assert.equal(stored(w).status, TicketStatus.CLOSED);
    }
  });

  it('refuses to close twice, and a closed ticket takes no status change', async () => {
    const w = ticketIn(TicketStatus.CLOSED);
    await assert.rejects(close(w, staff), TicketClosedError);
    await assert.rejects(change(w, staff, TicketStatus.IN_PROGRESS), TicketClosedError);
    assert.equal(stored(w).status, TicketStatus.CLOSED);
    assert.equal((stored(w).closedAt as Date).getTime(), 0, 'closed_at is never rewritten');
  });

  it('is for staff only', async () => {
    for (const [actor, error] of [
      [ownerPrincipal, PermissionDeniedError],
      [viewer, PermissionDeniedError],
      [stranger, TicketNotFoundError],
    ] as const) {
      const w = ticketIn(TicketStatus.RESOLVED);
      await assert.rejects(close(w, actor), error);
      assert.equal(stored(w).status, TicketStatus.RESOLVED);
    }
  });

  it('rejects messages after the close (the message handler sees the closed ticket)', async () => {
    const w = ticketIn(TicketStatus.OPEN);
    await close(w, staff);
    await assert.rejects(
      new SendTicketMessageHandler(w.dataSource, w.tickets as never, w.messages as never, w.access, w.attachments).execute(
        new SendTicketMessageCommand(ownerPrincipal, 'ticket-1', { content: 'one more thing' }),
      ),
      TicketClosedError,
    );
    assert.equal(w.state.messages.length, 0);
  });
});
