import { NotFoundException } from '@nestjs/common';

export class TicketNotFoundError extends NotFoundException {
  constructor(id: string) {
    super({ code: 'TICKET_NOT_FOUND', message: `Ticket ${id} was not found` });
  }
}
