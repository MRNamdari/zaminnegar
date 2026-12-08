import { NotFoundException } from '@nestjs/common';

export class DocumentNotFoundError extends NotFoundException {
  constructor(id: string) {
    super({ code: 'DOCUMENT_NOT_FOUND', message: `Document ${id} was not found` });
  }
}
