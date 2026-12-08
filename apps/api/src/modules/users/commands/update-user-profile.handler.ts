import { BadRequestException, Inject } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DataSource, EntityManager } from 'typeorm';
import { AUTH_CONFIG, type AuthConfig } from '../../auth/auth.config';
import type { E164Phone } from '../../auth/auth.types';
import { UpdateUserProfileResponseDto } from '../dto/update-user-profile-response.dto';
import { OtpPurpose } from '../../auth/entities/otp-challenge.entity';
import { User } from '../entities/user.entity';
import { CurrentPasswordRequiredError } from '../../auth/errors/current-password-required.error';
import { InvalidCurrentPasswordError } from '../../auth/errors/invalid-current-password.error';
import { PhoneTakenError } from '../../auth/errors/phone-taken.error';
import { UserNotFoundError } from '../../auth/errors/user-not-found.error';
import { UserRepository } from '../repositories/user.repository';
import { OtpService, type IssuedOtp } from '../../auth/services/otp.service';
import { PasswordService } from '../../auth/services/password.service';
import { SessionService } from '../../auth/services/session.service';
import { UserEditAccessService } from '../services/user-edit-access.service';
import { normalizeIranMobile } from '../../auth/utils/iran-phone';
import { translateUniqueViolation } from '../../auth/utils/unique-violation';
import { execute, firstRow } from '../../auth/utils/sql';
import { UpdateUserProfileCommand } from './update-user-profile.command';

/**
 * Changes username, email, password and the two phone numbers, for the owner of the account or a holder of
 * `user:update`.
 *
 *  - username and email are applied at once; uniqueness is enforced by the database and reported as
 *    `USERNAME_TAKEN` / `PHONE_TAKEN`;
 *  - a new password needs the current one from the owner, and ends every session of the account;
 *  - a new phone number (primary or second) is NOT applied: a code is issued and sent to it, and
 *    `ConfirmPhoneChangeHandler` applies it. A number already held by any account, this one included, is refused;
 *  - the second number is removed at once with `secondaryPhone: null`; the owner needs the current password for it.
 */
@CommandHandler(UpdateUserProfileCommand)
export class UpdateUserProfileHandler implements ICommandHandler<UpdateUserProfileCommand, UpdateUserProfileResponseDto> {
  constructor(
    private readonly dataSource: DataSource,
    private readonly access: UserEditAccessService,
    private readonly users: UserRepository,
    private readonly passwords: PasswordService,
    private readonly otp: OtpService,
    private readonly sessions: SessionService,
    @Inject(AUTH_CONFIG) private readonly config: AuthConfig,
  ) {}

  async execute({ actor, userId, dto, ip }: UpdateUserProfileCommand): Promise<UpdateUserProfileResponseDto> {
    const changing = [
      ...(dto.username !== undefined ? ['username'] : []),
      ...(dto.email !== undefined ? ['email'] : []),
      ...(dto.newPassword !== undefined ? ['password'] : []),
      ...(dto.phone !== undefined ? ['phone'] : []),
      ...(dto.secondaryPhone !== undefined ? ['secondaryPhone'] : []),
    ];
    this.access.assertMayEdit(actor, userId, changing);

    const phone = this.normalize(dto.phone);
    const secondary = dto.secondaryPhone === null ? null : this.normalize(dto.secondaryPhone);
    if (phone && phone === secondary) throw new PhoneTakenError();

    const removesSecondary = secondary === null;
    if ((dto.newPassword !== undefined || removesSecondary) && actor.user.id === userId) {
      await this.assertCurrentPassword(userId, dto.currentPassword);
    }
    const newHash = dto.newPassword === undefined ? undefined : await this.passwords.hash(dto.newPassword);

    const { user, phoneChallenge, secondaryChallenge } = await this.dataSource
      .transaction(
        async (
          manager,
        ): Promise<{ user: User; phoneChallenge: IssuedOtp | null; secondaryChallenge: IssuedOtp | null }> => {
          const target = await this.users.lockById(userId, manager);
          if (!target) throw new UserNotFoundError();
          await this.access.assertMayTouch(actor, target, manager);

          const patch: { username?: string; email?: string | null; secondaryPhone?: null } = {};
          if (dto.username !== undefined && dto.username !== target.username) {
            // An unfinished registration never reserves a username (the same rule as in registration).
            await execute(
              manager,
              `DELETE FROM users WHERE phone_verified_at IS NULL AND phone IS NOT NULL AND username = $1 AND id <> $2`,
              [dto.username, userId],
            );
            patch.username = dto.username;
          }
          if (dto.email !== undefined) patch.email = dto.email;
          if (removesSecondary && target.secondaryPhone !== null) patch.secondaryPhone = null;
          if (Object.keys(patch).length > 0) await manager.getRepository(User).update({ id: userId }, patch);

          if (newHash !== undefined) {
            await this.users.setPasswordHash(userId, newHash, manager);
            await this.sessions.revokeAllForUser(manager, userId);
          }

          // Lock order: the user row first, then the OTP subjects (the same order as `ConfirmPhoneChangeHandler`).
          const phoneChallenge =
            phone && phone !== target.phone
              ? await this.issuePhoneChange(manager, userId, phone, OtpPurpose.phoneChange, ip)
              : null;
          const secondaryChallenge =
            secondary && secondary !== target.secondaryPhone
              ? await this.issuePhoneChange(manager, userId, secondary, OtpPurpose.secondaryPhoneChange, ip)
              : null;

          const updated = await this.users.findById(userId, manager);
          if (!updated) throw new UserNotFoundError();
          return { user: updated, phoneChallenge, secondaryChallenge };
        },
      )
      .catch((error: unknown) => {
        throw translateUniqueViolation(error);
      });

    if (phoneChallenge && phone) this.otp.dispatch(phone, phoneChallenge.code, OtpPurpose.phoneChange);
    if (secondaryChallenge && secondary) this.otp.dispatch(secondary, secondaryChallenge.code, OtpPurpose.secondaryPhoneChange);
    return UpdateUserProfileResponseDto.of(user, phoneChallenge, secondaryChallenge);
  }

  private normalize(value: string | undefined): E164Phone | undefined {
    if (value === undefined) return undefined;
    const phone = normalizeIranMobile(value);
    if (!phone) throw new BadRequestException({ code: 'INVALID_PHONE', message: 'phone must be a valid Iranian mobile number' });
    return phone;
  }

  /**
   * The code goes to the NEW number and is keyed by it; it can only be redeemed for this account. A number that is
   * already held in either phone column of any account, this one included, is refused (callers skip a number the
   * account already has in that very column).
   */
  private async issuePhoneChange(
    manager: EntityManager,
    userId: string,
    phone: E164Phone,
    purpose: OtpPurpose,
    ip: string | null,
  ): Promise<IssuedOtp> {
    const taken = await firstRow<{ one: number }>(
      manager,
      `SELECT 1 AS one FROM users WHERE (phone = $1 AND phone_verified_at IS NOT NULL) OR secondary_phone = $1 LIMIT 1`,
      [phone],
    );
    if (taken) throw new PhoneTakenError();
    return this.otp.issue(manager, { subjectKey: phone, purpose, userId, ip });
  }

  /**
   * Checked outside the transaction so that a wrong password still counts against the account (a thrown error would
   * roll the counter back); the failure counter and lockout are the ones of the login.
   */
  private async assertCurrentPassword(userId: string, currentPassword: string | undefined): Promise<void> {
    if (currentPassword === undefined) throw new CurrentPasswordRequiredError();
    const check = await this.passwords.verify(await this.users.findPasswordHash(userId), currentPassword);
    if (check.valid) return;
    const { maxFailedAttempts, lockoutSeconds } = this.config.login;
    await this.users.registerFailedLogin(userId, maxFailedAttempts, lockoutSeconds);
    throw new InvalidCurrentPasswordError();
  }
}
