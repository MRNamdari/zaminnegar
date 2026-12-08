import { NotFoundException } from '@nestjs/common';

export class DocumentFileMissingError extends NotFoundException {
  constructor() {
    super({ code: 'DOCUMENT_FILE_MISSING', message: 'The stored file is missing' });
  }
}
