import { ConflictException } from '@nestjs/common';

export class OwnerRoleManagedError extends ConflictException {
  constructor() {
    super({
      code: 'OWNER_ROLE_MANAGED',
      message:
        'The owner role follows the owner records of the project: change or delete the owner record instead',
    });
  }
}
