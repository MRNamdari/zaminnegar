import { BadRequestException } from '@nestjs/common';

export class ReviewNoteRequiredError extends BadRequestException {
  constructor() {
    super({ code: 'REVIEW_NOTE_REQUIRED', message: 'Say why the document was rejected' });
  }
}
