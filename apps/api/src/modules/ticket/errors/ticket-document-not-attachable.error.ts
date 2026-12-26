import { UnprocessableEntityException } from '@nestjs/common';

/**
 * One answer for every reason a document cannot be attached (it does not exist, was deleted, belongs to another
 * parcel or owner, was uploaded by somebody else, or the sender may not read it), so that the answer does not tell
 * a caller which documents exist.
 */
export class TicketDocumentNotAttachableError extends UnprocessableEntityException {
  constructor(public readonly documentIds: readonly string[]) {
    super({
      code: 'TICKET_DOCUMENT_NOT_ATTACHABLE',
      message: 'These documents cannot be attached to this ticket: upload them for the ticket\'s parcel and owner yourself first',
      documentIds,
    });
  }
}
