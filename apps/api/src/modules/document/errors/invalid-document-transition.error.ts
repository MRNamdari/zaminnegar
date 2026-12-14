import { ConflictException } from '@nestjs/common';

export class InvalidDocumentTransitionError extends ConflictException {
  constructor(from: string, to: string) {
    super({
      code: 'INVALID_DOCUMENT_TRANSITION',
      message: `A document that is ${from} cannot become ${to}`,
    });
  }
}
