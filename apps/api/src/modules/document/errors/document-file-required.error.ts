import { BadRequestException } from '@nestjs/common';

export class DocumentFileRequiredError extends BadRequestException {
  constructor(message = 'Send the document as multipart/form-data with exactly one `file` part') {
    super({ code: 'DOCUMENT_FILE_REQUIRED', message });
  }
}
