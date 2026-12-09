import { ConflictException } from '@nestjs/common';

export class OwnerContactLockedError extends ConflictException {
  constructor(field: string) {
    super({
      code: 'OWNER_CONTACT_LOCKED',
      message: `The ${field} belongs to the person's own account and cannot be changed from here`,
    });
  }
}
