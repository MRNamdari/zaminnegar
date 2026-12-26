import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { TicketStatus } from '@/common/enums/ticket-status.enum';
import { canTransition, isClosed, transitionsFrom } from './ticket-status.rules';

const { OPEN, IN_PROGRESS, WAITING_FOR_OWNER, RESOLVED, CLOSED } = TicketStatus;

describe('ticket status transitions', () => {
  it('allows exactly the transitions of the specification', () => {
    assert.deepEqual([...transitionsFrom(OPEN)], [IN_PROGRESS, WAITING_FOR_OWNER, RESOLVED, CLOSED]);
    assert.deepEqual([...transitionsFrom(IN_PROGRESS)], [WAITING_FOR_OWNER, RESOLVED, CLOSED]);
    assert.deepEqual([...transitionsFrom(WAITING_FOR_OWNER)], [IN_PROGRESS, RESOLVED, CLOSED]);
    assert.deepEqual([...transitionsFrom(RESOLVED)], [CLOSED]);
  });

  it('never leaves CLOSED, not even to itself', () => {
    for (const to of Object.values(TicketStatus)) assert.equal(canTransition(CLOSED, to), false);
  });

  it('refuses moving back to OPEN and staying in place', () => {
    for (const from of Object.values(TicketStatus)) {
      assert.equal(canTransition(from, OPEN), false);
      assert.equal(canTransition(from, from), false);
    }
  });

  it('refuses reopening a resolved ticket', () => {
    assert.equal(canTransition(RESOLVED, IN_PROGRESS), false);
    assert.equal(canTransition(RESOLVED, WAITING_FOR_OWNER), false);
  });

  it('knows only CLOSED is closed', () => {
    for (const status of Object.values(TicketStatus)) assert.equal(isClosed(status), status === CLOSED);
  });
});
