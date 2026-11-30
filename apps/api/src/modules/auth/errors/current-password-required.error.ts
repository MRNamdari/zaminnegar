import { BadRequestException } from '@nestjs/common';

export class CurrentPasswordRequiredError extends BadRequestException {
  constructor() {
    super({ code: 'CURRENT_PASSWORD_REQUIRED', message: 'currentPassword is required to change your own password' });
  }
}
