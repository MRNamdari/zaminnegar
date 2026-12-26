import { ConflictException } from '@nestjs/common';

/** A closed ticket is final: no messages, no status changes, no reopening. */
export class TicketClosedError extends ConflictException {
  constructor(id: string) {
    super({ code: 'TICKET_CLOSED', message: `Ticket ${id} is closed: it takes no messages and no changes. Open a new ticket for further help` });
  }
}
