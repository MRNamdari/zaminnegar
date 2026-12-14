import { BadGatewayException } from '@nestjs/common';

/** The file server returned bytes that do not match the hash recorded when the document was uploaded. */
export class DocumentIntegrityError extends BadGatewayException {
  constructor(id: string) {
    super({
      code: 'DOCUMENT_INTEGRITY_FAILED',
      message: `The stored file of document ${id} does not match its recorded hash`,
    });
  }
}
