import { ConflictException } from '@nestjs/common';

export class UsernameTakenError extends ConflictException {
  constructor() {
    super({ code: 'USERNAME_TAKEN', message: 'The username belongs to another account' });
  }
}
