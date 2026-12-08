import { UnsupportedMediaTypeException } from '@nestjs/common';

export class UnsupportedFileTypeError extends UnsupportedMediaTypeException {
  constructor() {
    super({ code: 'UNSUPPORTED_FILE_TYPE', message: 'Only PDF, JPEG and PNG files are accepted' });
  }
}
