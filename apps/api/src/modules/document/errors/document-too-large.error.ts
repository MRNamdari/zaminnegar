import { PayloadTooLargeException } from '@nestjs/common';

export class DocumentTooLargeError extends PayloadTooLargeException {
  constructor(maxBytes: number) {
    super({
      code: 'DOCUMENT_TOO_LARGE',
      message: `The file is larger than the ${Math.floor(maxBytes / (1024 * 1024))} MB limit`,
    });
  }
}
