import { UnsupportedMediaTypeException } from '@nestjs/common';

export class UnsupportedDocumentTypeError extends UnsupportedMediaTypeException {
  constructor() {
    super({
      code: 'UNSUPPORTED_DOCUMENT_TYPE',
      message: 'Only PDF, JPG, JPEG, PNG and TIFF files are accepted, and the content must match the file extension',
    });
  }
}
