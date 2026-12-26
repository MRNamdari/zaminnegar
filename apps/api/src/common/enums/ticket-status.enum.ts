export enum TicketStatus {
  /** Created by the owner, not yet picked up. */
  OPEN = 'OPEN',
  IN_PROGRESS = 'IN_PROGRESS',
  /** Staff asked the owner for something. */
  WAITING_FOR_OWNER = 'WAITING_FOR_OWNER',
  RESOLVED = 'RESOLVED',
  /** Terminal: nothing about the ticket changes any more, and it is never reopened. */
  CLOSED = 'CLOSED',
}
