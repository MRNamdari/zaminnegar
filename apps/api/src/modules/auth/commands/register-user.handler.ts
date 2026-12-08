import { BadRequestException } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DataSource } from 'typeorm';
import {
  AccessPolicyService,
  projectAttributes,
} from '../abilities/access-policy.service';
import { OtpDispatchResponseDto } from '../dto/otp-dispatch-response.dto';
import { OtpPurpose } from '../entities/otp-challenge.entity';
import { Action, Resource } from '../permissions';
import { UserRepository } from '../../users/repositories/user.repository';
import { OtpService, type IssuedOtp } from '../services/otp.service';
import { PasswordService } from '../services/password.service';
import { normalizeIranMobile } from '../utils/iran-phone';
import { advisoryLock, execute, firstRow } from '../utils/sql';
import { RegisterUserCommand } from './register-user.command';

/**
 * Starts a registration. The answer is the same whether the username or phone is free or already registered, so
 * the endpoint cannot be used to look accounts up:
 *
 *  - the Argon2 hash is always computed, and a challenge row is always written (rate limits behave identically);
 *  - only for a free username and phone is an account row (still unusable) created and a code sent;
 *  - an unverified registration never reserves a username or phone: the newest attempt replaces it.
 */
@CommandHandler(RegisterUserCommand)
export class RegisterUserHandler implements ICommandHandler<RegisterUserCommand, OtpDispatchResponseDto> {
  constructor(
    private readonly dataSource: DataSource,
    private readonly passwords: PasswordService,
    private readonly otp: OtpService,
    private readonly users: UserRepository,
    private readonly policy: AccessPolicyService,
  ) {}

  async execute({
    actor,
    dto,
    ip,
    projectId,
  }: RegisterUserCommand): Promise<OtpDispatchResponseDto> {
    this.policy.assertCan(
      actor,
      Action.invite,
      Resource.member,
      projectAttributes(Resource.member, projectId),
    );
    const phone = normalizeIranMobile(dto.phone);
    if (!phone) throw new BadRequestException({ code: 'INVALID_PHONE', message: 'phone must be a valid Iranian mobile number' });
    const passwordHash = await this.passwords.hash(dto.password);

    const result = await this.dataSource.transaction(async (manager): Promise<IssuedOtp & { deliver: boolean }> => {
      // Fixed lock order: username, then phone (inside `otp.issue`).
      await advisoryLock(manager, `register:${dto.username}`);
      await this.otp.lock(manager, phone);

      // Finished accounts, and legacy accounts without a phone, own their username and phone for good; a second phone number is owned by its account.
      const taken = await firstRow<{ one: number }>(
        manager,
        `SELECT 1 AS one FROM users WHERE ((phone_verified_at IS NOT NULL OR phone IS NULL) AND (username = $1 OR phone = $2)) OR secondary_phone = $2 LIMIT 1`,
        [dto.username, phone],
      );
      if (taken) {
        const decoy = await this.otp.issue(manager, { subjectKey: phone, purpose: OtpPurpose.registration, userId: null, ip });
        return { ...decoy, deliver: false };
      }

      await execute(
        manager,
        `DELETE FROM users WHERE phone_verified_at IS NULL AND phone IS NOT NULL AND (username = $1 OR phone = $2)`,
        [dto.username, phone],
      );
      const user = await this.users.insertPendingRegistration(manager, {
        username: dto.username,
        phone,
        email: dto.email ?? null,
        passwordHash,
        projectId,
      });
      if (!user) throw new Error('User was not stored');
      const issued = await this.otp.issue(manager, { subjectKey: phone, purpose: OtpPurpose.registration, userId: user.id, ip });
      return { ...issued, deliver: true };
    });

    if (result.deliver) this.otp.dispatch(phone, result.code, OtpPurpose.registration);
    return OtpDispatchResponseDto.of(result);
  }
}
