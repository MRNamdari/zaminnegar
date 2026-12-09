import { BadRequestException } from '@nestjs/common';

export class InvalidNationalIdError extends BadRequestException {
  constructor() {
    super({
      code: 'INVALID_NATIONAL_ID',
      message: 'nationalId must be exactly 10 digits',
    });
  }
}
