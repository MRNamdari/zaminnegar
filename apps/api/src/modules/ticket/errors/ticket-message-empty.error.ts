import { UnprocessableEntityException } from '@nestjs/common';

export class TicketMessageEmptyError extends UnprocessableEntityException {
  constructor() {
    super({ code: 'TICKET_MESSAGE_EMPTY', message: 'A message needs some text' });
  }
}
