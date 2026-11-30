import { ConflictException } from '@nestjs/common';

export class PhoneTakenError extends ConflictException {
  constructor() {
    super({ code: 'PHONE_TAKEN', message: 'The phone number is already in use' });
  }
}
