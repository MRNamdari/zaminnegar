import { ConflictException } from '@nestjs/common';

export class OwnerRoleConflictError extends ConflictException {
  constructor() {
    super({
      code: 'OWNER_ROLE_CONFLICT',
      message:
        'This person already holds another role in this project; a user holds one role per project, so no owner record can be created for them here',
    });
  }
}
