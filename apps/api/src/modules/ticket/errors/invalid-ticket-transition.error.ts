import { ConflictException } from '@nestjs/common';

export class InvalidTicketTransitionError extends ConflictException {
  constructor(from: string, to: string) {
    super({ code: 'INVALID_TICKET_TRANSITION', message: `A ticket that is ${from} cannot become ${to}` });
  }
}
