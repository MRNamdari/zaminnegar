import { BadRequestException } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DataSource } from 'typeorm';
import { OtpPurpose } from '../../auth/entities/otp-challenge.entity';
import type { User } from '../entities/user.entity';
import { InvalidOtpError } from '../../auth/errors/invalid-otp.error';
import { OtpAttemptsExceededError } from '../../auth/errors/otp-attempts-exceeded.error';
import { UserNotFoundError } from '../../auth/errors/user-not-found.error';
import { UserRepository } from '../repositories/user.repository';
import { OtpService, type VerifyOtpOutcome } from '../../auth/services/otp.service';
import { UserEditAccessService } from '../services/user-edit-access.service';
import { normalizeIranMobile } from '../../auth/utils/iran-phone';
import { execute } from '../../auth/utils/sql';
import { translateUniqueViolation } from '../../auth/utils/unique-violation';
import { ConfirmPhoneChangeCommand } from './confirm-phone-change.command';

/** What differs between the two numbers: the field the policy checks, the code's purpose and the statement that applies it. */
const SLOTS = {
  primary: {
    field: 'phone',
    purpose: OtpPurpose.phoneChange,
    apply: `UPDATE users SET phone = $2, phone_verified_at = now(), updated_at = now() WHERE id = $1`,
  },
  secondary: {
    field: 'secondaryPhone',
    purpose: OtpPurpose.secondaryPhoneChange,
    apply: `UPDATE users SET secondary_phone = $2, updated_at = now() WHERE id = $1`,
  },
} as const;

type Outcome = Extract<VerifyOtpOutcome, { ok: false }> | { ok: true; user: User };

/**
 * Applies a change of the primary or the second phone number once the new number proved ownership with the code
 * `UpdateUserProfileHandler` sent. A number that is already the account's other number fails with `PHONE_TAKEN`.
 */
@CommandHandler(ConfirmPhoneChangeCommand)
export class ConfirmPhoneChangeHandler implements ICommandHandler<ConfirmPhoneChangeCommand, User> {
  constructor(
    private readonly dataSource: DataSource,
    private readonly access: UserEditAccessService,
    private readonly users: UserRepository,
    private readonly otp: OtpService,
  ) {}

  async execute({ actor, userId, dto, slot }: ConfirmPhoneChangeCommand): Promise<User> {
    const { field, purpose, apply } = SLOTS[slot];
    this.access.assertMayEdit(actor, userId, [field]);
    const phone = normalizeIranMobile(dto.phone);
    if (!phone) throw new BadRequestException({ code: 'INVALID_PHONE', message: 'phone must be a valid Iranian mobile number' });

    // The outcome is returned, not thrown, so the attempt counter commits even when the code is wrong.
    const outcome = await this.dataSource
      .transaction(async (manager): Promise<Outcome> => {
        // Lock order: the user row first, then the OTP subject (the same order as `UpdateUserProfileHandler`).
        const target = await this.users.lockById(userId, manager);
        if (!target) throw new UserNotFoundError();
        await this.access.assertMayTouch(actor, target, manager);

        const verified = await this.otp.verify(manager, { subjectKey: phone, purpose, code: dto.code });
        if (!verified.ok) return verified;
        // The code must have been issued for this very account.
        if (verified.userId !== userId) return { ok: false, reason: 'invalid' };

        // An unfinished registration never reserves a phone number (the same rule as in registration).
        await execute(manager, `DELETE FROM users WHERE phone_verified_at IS NULL AND phone IS NOT NULL AND phone = $1 AND id <> $2`, [phone, userId]);
        await execute(manager, apply, [userId, phone]);

        const user = await this.users.findById(userId, manager);
        if (!user) throw new UserNotFoundError();
        return { ok: true, user };
      })
      .catch((error: unknown) => {
        throw translateUniqueViolation(error);
      });

    if (!outcome.ok) throw outcome.reason === 'exhausted' ? new OtpAttemptsExceededError() : new InvalidOtpError();
    return outcome.user;
  }
}
