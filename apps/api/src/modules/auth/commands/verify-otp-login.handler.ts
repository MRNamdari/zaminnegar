import { Inject } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DataSource } from 'typeorm';
import { AUTH_CONFIG, type AuthConfig } from '../auth.config';
import { OtpPurpose } from '../entities/otp-challenge.entity';
import { InvalidOtpError } from '../errors/invalid-otp.error';
import { OtpAttemptsExceededError } from '../errors/otp-attempts-exceeded.error';
import { UserRepository } from '../../users/repositories/user.repository';
import { OtpService, type VerifyOtpOutcome } from '../services/otp.service';
import { SessionService } from '../services/session.service';
import {
  canSignInWithCode,
  loginOtpSubjectKey,
} from './request-otp-login.handler';
import type { SessionResult } from './session-result';
import { VerifyOtpLoginCommand } from './verify-otp-login.command';

export function activeProjectForOwnerAccount(
  projectIds: readonly string[],
): string | null {
  return projectIds.length === 1 ? projectIds[0] : null;
}

/**
 * Signs in with the code that `RequestOtpLoginHandler` sent. A wrong code counts against the account (with the
 * `OTP_LOGIN_*` limits, on top of the per-code attempt cap), and the failure is committed before it is reported.
 * For an owner account whose phone is not verified yet, a correct code is what verifies it.
 */
@CommandHandler(VerifyOtpLoginCommand)
export class VerifyOtpLoginHandler implements ICommandHandler<
  VerifyOtpLoginCommand,
  SessionResult
> {
  constructor(
    private readonly dataSource: DataSource,
    private readonly users: UserRepository,
    private readonly otp: OtpService,
    private readonly sessions: SessionService,
    @Inject(AUTH_CONFIG) private readonly config: AuthConfig,
  ) {}

  async execute({ dto, client }: VerifyOtpLoginCommand): Promise<SessionResult> {
    const found = await this.users.findLoginCandidate(dto.username);
    const candidate = canSignInWithCode(found) ? found : undefined;

    // The outcome is returned, not thrown, so the attempt counter commits even when the code is wrong.
    const outcome = await this.dataSource.transaction(
      async (manager): Promise<VerifyOtpOutcome | { ok: 'signed-in'; result: SessionResult }> => {
        const verified = await this.otp.verify(manager, {
          subjectKey: loginOtpSubjectKey(dto.username, candidate),
          purpose: OtpPurpose.login,
          code: dto.code,
        });
        if (!verified.ok) return verified;
        // The code must belong to the account being signed in (the phone may have changed hands meanwhile).
        if (!candidate || candidate.id !== verified.userId)
          return { ok: false, reason: 'invalid' };

        if (!candidate.phoneVerified)
          await this.users.markPhoneVerified(candidate.id, candidate.phone, manager);
        await this.users.clearLoginFailures(candidate.id, manager);
        const ownerProjectIds = await this.users.findOwnerProjectIds(
          candidate.id,
          manager,
        );
        const activeProjectId = activeProjectForOwnerAccount(ownerProjectIds);
        const session = await this.sessions.issue(
          manager,
          candidate.id,
          client,
          activeProjectId,
        ); // replaces the previous session
        return {
          ok: 'signed-in',
          result: {
            session,
            user: {
              id: candidate.id,
              username: candidate.username,
              phone: candidate.phone,
              email: candidate.email,
            },
          },
        };
      },
    );

    if (outcome.ok === 'signed-in') return outcome.result;

    // Failures count against the account, but not while it is locked (the lock must not be extendable).
    if (candidate) {
      const { maxFailedAttempts, lockoutSeconds } = this.config.otpLogin;
      await this.users.registerFailedLogin(
        candidate.id,
        maxFailedAttempts,
        lockoutSeconds,
      );
    }
    throw outcome.ok === false && outcome.reason === 'exhausted'
      ? new OtpAttemptsExceededError()
      : new InvalidOtpError();
  }
}
