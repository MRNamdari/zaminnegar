import { QueryFailedError } from 'typeorm';
import { PhoneTakenError } from '../errors/phone-taken.error';
import { UsernameTakenError } from '../errors/username-taken.error';

/**
 * Names which unique constraint of `users` a database error violated. Anything else (other constraints, other
 * errors) is returned unchanged, so it still reaches `DatabaseExceptionFilter`.
 */
export function translateUniqueViolation(error: unknown): unknown {
  if (!(error instanceof QueryFailedError)) return error;
  const { code, constraint } = error.driverError as { code?: string; constraint?: string };
  if (code !== '23505') return error;
  if (constraint === 'uq_users__username') return new UsernameTakenError();
  // `uq_users__phones` is raised by the `users_check_phones` trigger: a number held in the other phone column.
  if (constraint === 'uq_users__phone' || constraint === 'uq_users__secondary_phone' || constraint === 'uq_users__phones') {
    return new PhoneTakenError();
  }
  return error;
}
