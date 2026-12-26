import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { TicketStatus } from '@/common/enums/ticket-status.enum';
import { Target } from '../../auth/permissions';
import { PermissionDeniedError } from '../../auth/errors/permission-denied.error';
import type { TicketListFilter } from '../repositories/ticket.repository';
import { TicketNotFoundError } from '../errors';
import {
  OWNER_USER, P1, P2, otherOwnerPrincipal, ownerPrincipal, policy, staff, stranger, ticketRow, viewer, world,
} from '../testing/ticket.fixture';
import { GetAllTicketsQuery } from './get-all-tickets.query';
import { GetOwnerTicketsQuery } from './get-owner-tickets.query';
import { GetTicketMessagesHandler } from './get-ticket-messages.handler';
import { GetTicketMessagesQuery } from './get-ticket-messages.query';
import { GetTicketHandler } from './get-ticket.handler';
import { GetTicketQuery } from './get-ticket.query';
import { GetAllTicketsHandler, GetOwnerTicketsHandler, narrowToOwn } from './ticket-list.handlers';

const filter = (patch: Partial<TicketListFilter> = {}): TicketListFilter => ({ page: 1, limit: 20, ...patch });

/** Reads: the stored tickets, and what the list was asked for. */
function reads(w: ReturnType<typeof world>) {
  const asked: { filter: TicketListFilter; scope: { grants: { target: string; projectIds: readonly string[] | null }[]; userId: string }; order: string }[] = [];
  const pages: unknown[] = [];
  const tickets = {
    findDetailById: async (id: string) => (w.state.tickets.get(id) ? { ...w.state.tickets.get(id) } : null),
    findById: async (id: string) => (w.state.tickets.get(id) ? { ...w.state.tickets.get(id) } : null),
    findPage: async (f: TicketListFilter, scope: never, order: string) => (asked.push({ filter: f, scope, order }), { items: [], total: 0, page: f.page, limit: f.limit }),
  };
  const stored = [{ id: 'm1', senderId: OWNER_USER }, { id: 'm2', senderId: 'user-2' }, { id: 'm3', senderId: OWNER_USER }];
  const messages = { findPage: async (ticketId: string, page: unknown) => (pages.push([ticketId, page]), { items: stored.map((m) => ({ ...m })), total: 3, page: 1, limit: 20 }) };
  return { tickets, messages, asked, pages };
}
const withTicket = () => world({ tickets: [ticketRow()] });

describe('GetTicketHandler and GetTicketMessagesHandler', () => {
  it('give the ticket and its conversation to its owner and to staff who may read tickets', async () => {
    for (const actor of [ownerPrincipal, staff, viewer]) {
      const w = withTicket();
      const r = reads(w);
      const ticket = await new GetTicketHandler(r.tickets as never, w.access).execute(new GetTicketQuery(actor, 'ticket-1'));
      assert.equal(ticket.id, 'ticket-1');
      await new GetTicketMessagesHandler(r.tickets as never, r.messages as never, w.access).execute(new GetTicketMessagesQuery(actor, 'ticket-1', { page: 2, limit: 5 }));
      assert.deepEqual(r.pages, [['ticket-1', { page: 2, limit: 5 }]]);
    }
  });

  it('tell the owner\'s messages from staff\'s, whoever reads them', async () => {
    for (const actor of [ownerPrincipal, staff, viewer]) {
      const w = withTicket();
      const r = reads(w);
      const result = await new GetTicketMessagesHandler(r.tickets as never, r.messages as never, w.access).execute(new GetTicketMessagesQuery(actor, 'ticket-1', { page: 1, limit: 20 }));
      assert.deepEqual(result.items.map((m) => m.fromOwner), [true, false, true]);
    }
  });

  it('say another owner\'s ticket, a stranger\'s view of it and a missing ticket do not exist', async () => {
    for (const [actor, id] of [[otherOwnerPrincipal, 'ticket-1'], [stranger, 'ticket-1'], [ownerPrincipal, 'nope']] as const) {
      const w = withTicket();
      const r = reads(w);
      await assert.rejects(new GetTicketHandler(r.tickets as never, w.access).execute(new GetTicketQuery(actor, id)), TicketNotFoundError);
      await assert.rejects(new GetTicketMessagesHandler(r.tickets as never, r.messages as never, w.access).execute(new GetTicketMessagesQuery(actor, id, { page: 1, limit: 20 })), TicketNotFoundError);
      assert.deepEqual(r.pages, [], 'no message is read for a ticket the caller may not see');
    }
  });

  it('read a closed ticket just the same', async () => {
    const w = world({ tickets: [ticketRow({ status: TicketStatus.CLOSED, closedAt: new Date() })] });
    const r = reads(w);
    assert.equal((await new GetTicketHandler(r.tickets as never, w.access).execute(new GetTicketQuery(ownerPrincipal, 'ticket-1'))).status, TicketStatus.CLOSED);
  });

  it('give nobody a permission error where a not-found would do', async () => {
    // a caller with no read grant on tickets at all is "not found", never "forbidden": the ticket's existence is not revealed
    const w = withTicket();
    const r = reads(w);
    await assert.rejects(new GetTicketHandler(r.tickets as never, w.access).execute(new GetTicketQuery(stranger, 'ticket-1')), (e: unknown) => !(e instanceof PermissionDeniedError));
  });
});

describe('ticket lists', () => {
  it('are scoped from the caller by the handler itself: an owner reaches only their own tickets', async () => {
    const w = withTicket();
    const r = reads(w);
    await new GetAllTicketsHandler(r.tickets as never, policy).execute(new GetAllTicketsQuery(ownerPrincipal, filter()));
    await new GetOwnerTicketsHandler(r.tickets as never, policy).execute(new GetOwnerTicketsQuery(ownerPrincipal, filter()));
    for (const { scope } of r.asked) {
      assert.equal(scope.userId, OWNER_USER);
      assert.deepEqual(scope.grants, [{ target: Target.own, projectIds: [P1] }]);
    }
    assert.deepEqual(r.asked.map((a) => a.order), ['activity', 'created']);
  });

  it('give staff the tickets of other owners, and no ticket of their own through the owner list', async () => {
    const w = withTicket();
    const r = reads(w);
    await new GetAllTicketsHandler(r.tickets as never, policy).execute(new GetAllTicketsQuery(staff, filter()));
    await new GetOwnerTicketsHandler(r.tickets as never, policy).execute(new GetOwnerTicketsQuery(staff, filter()));
    assert.deepEqual(r.asked[0].scope.grants, [{ target: Target.others, projectIds: [P1] }]);
    assert.deepEqual(r.asked[1].scope.grants, [], 'staff hold no own grant: the owner list matches nothing');
  });

  it('give a caller without any ticket grant nothing, and narrow to the project asked for', async () => {
    const w = withTicket();
    const r = reads(w);
    await new GetAllTicketsHandler(r.tickets as never, policy).execute(new GetAllTicketsQuery(stranger, filter()));
    await new GetAllTicketsHandler(r.tickets as never, policy).execute(new GetAllTicketsQuery(staff, filter({ projectId: P2 })));
    await new GetAllTicketsHandler(r.tickets as never, policy).execute(new GetAllTicketsQuery(staff, filter({ projectId: P1 })));
    assert.deepEqual(r.asked.map((a) => a.scope.grants), [[], [], [{ target: Target.others, projectIds: [P1] }]]);
  });

  it('pass the filters and the page on untouched', async () => {
    const w = withTicket();
    const r = reads(w);
    const f = filter({ page: 3, limit: 10, status: TicketStatus.OPEN, parcelId: 'parcel-1' });
    await new GetAllTicketsHandler(r.tickets as never, policy).execute(new GetAllTicketsQuery(staff, f));
    assert.deepEqual(r.asked[0].filter, f);
  });

  it('narrowToOwn turns "any" into "own" and drops "others"', () => {
    const scope = { resource: 'ticket', action: 'read', userId: 'u', grants: [{ target: Target.any, projectIds: null }, { target: Target.others, projectIds: ['p'] }, { target: Target.own, projectIds: ['p'] }] } as never;
    assert.deepEqual(narrowToOwn(scope).grants, [{ target: Target.own, projectIds: null }, { target: Target.own, projectIds: ['p'] }]);
  });
});
