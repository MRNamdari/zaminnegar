import { ForbiddenException } from '@nestjs/common';

/** 403, not 401: the session is valid, the client must run a fresh OTP check and retry. */
export class StepUpRequiredError extends ForbiddenException {
  constructor() {
    super({ code: 'STEP_UP_REQUIRED', message: 'Confirm your phone number again to do this' });
  }
}
