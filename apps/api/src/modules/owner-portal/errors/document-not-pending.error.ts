import { ConflictException } from '@nestjs/common';

export class DocumentNotPendingError extends ConflictException {
  constructor() {
    super({ code: 'DOCUMENT_NOT_PENDING', message: 'Only a document waiting for review can be reviewed' });
  }
}
