import { TicketStatus } from '@/common/enums/ticket-status.enum';

/**
 * Where a ticket may go from each status. CLOSED is terminal. The `tickets_guard` trigger of the Tickets migration
 * enforces the same table in the database: change both together.
 */
const TRANSITIONS: Record<TicketStatus, readonly TicketStatus[]> = {
  [TicketStatus.OPEN]: [TicketStatus.IN_PROGRESS, TicketStatus.WAITING_FOR_OWNER, TicketStatus.RESOLVED, TicketStatus.CLOSED],
  [TicketStatus.IN_PROGRESS]: [TicketStatus.WAITING_FOR_OWNER, TicketStatus.RESOLVED, TicketStatus.CLOSED],
  [TicketStatus.WAITING_FOR_OWNER]: [TicketStatus.IN_PROGRESS, TicketStatus.RESOLVED, TicketStatus.CLOSED],
  [TicketStatus.RESOLVED]: [TicketStatus.CLOSED],
  [TicketStatus.CLOSED]: [],
};

export const canTransition = (from: TicketStatus, to: TicketStatus): boolean => TRANSITIONS[from].includes(to);

export const transitionsFrom = (from: TicketStatus): readonly TicketStatus[] => TRANSITIONS[from];

/** A closed ticket takes no messages and no changes. */
export const isClosed = (status: TicketStatus): boolean => status === TicketStatus.CLOSED;
