import { ConflictException } from '@nestjs/common';

export class OwnerAlreadyExistsError extends ConflictException {
  constructor() {
    super({
      code: 'OWNER_ALREADY_EXISTS',
      message: 'This person already has an owner record in this project',
    });
  }
}
