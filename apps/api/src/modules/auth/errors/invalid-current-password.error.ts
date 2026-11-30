import { BadRequestException } from '@nestjs/common';

export class InvalidCurrentPasswordError extends BadRequestException {
  constructor() {
    super({ code: 'INVALID_CURRENT_PASSWORD', message: 'The current password is wrong' });
  }
}
