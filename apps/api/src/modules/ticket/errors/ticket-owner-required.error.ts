import { UnprocessableEntityException } from '@nestjs/common';

export class TicketOwnerRequiredError extends UnprocessableEntityException {
  constructor(projectId: string) {
    super({ code: 'TICKET_OWNER_REQUIRED', message: `You have no owner record in project ${projectId}, so you cannot open a ticket there` });
  }
}
