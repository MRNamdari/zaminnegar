import { ConflictException } from '@nestjs/common';

export class DocumentLimitReachedError extends ConflictException {
  constructor() {
    super({ code: 'DOCUMENT_LIMIT_REACHED', message: 'Too many documents on this parcel; delete one first' });
  }
}
