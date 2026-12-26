import { UnprocessableEntityException } from '@nestjs/common';

export class InvalidTicketSubjectError extends UnprocessableEntityException {
  constructor(subject: unknown) {
    super({ code: 'INVALID_TICKET_SUBJECT', message: `${String(subject)} is not a ticket subject` });
  }
}
