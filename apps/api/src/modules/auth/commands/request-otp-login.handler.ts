import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DataSource } from 'typeorm';
import { OtpDispatchResponseDto } from '../dto/otp-dispatch-response.dto';
import { OtpPurpose } from '../entities/otp-challenge.entity';
import type { E164Phone } from '../auth.types';
import {
  UserRepository,
  type LoginCandidate,
} from '../../users/repositories/user.repository';
import { OtpService, type IssuedOtp } from '../services/otp.service';
import { RequestOtpLoginCommand } from './request-otp-login.command';

/**
 * Can this account sign in with a code right now? It needs a phone to send to, must be active and not locked, and
 * its phone must be verified, except for an owner account (`otpLoginOnly`), whose first code login is what proves
 * the phone staff entered.
 */
export function canSignInWithCode(
  candidate: LoginCandidate | undefined,
): candidate is LoginCandidate & { phone: E164Phone } {
  return (
    candidate !== undefined &&
    candidate.isActive &&
    !candidate.locked &&
    candidate.phone !== null &&
    (candidate.phoneVerified || candidate.otpLoginOnly)
  );
}

/** What the code is keyed on: the account's phone, or a key of its own for a username that cannot sign in. */
export function loginOtpSubjectKey(
  username: string,
  candidate: (LoginCandidate & { phone: E164Phone }) | undefined,
): string {
  return candidate ? candidate.phone : `username:${username}`;
}

/**
 * Sends a sign-in code to the primary phone of the named account. The answer is identical for unknown, deactivated,
 * locked and unverified accounts (a decoy challenge is stored instead, so limits and timing match; nothing is sent).
 */
@CommandHandler(RequestOtpLoginCommand)
export class RequestOtpLoginHandler implements ICommandHandler<
  RequestOtpLoginCommand,
  OtpDispatchResponseDto
> {
  constructor(
    private readonly dataSource: DataSource,
    private readonly users: UserRepository,
    private readonly otp: OtpService,
  ) {}

  async execute({
    dto,
    ip,
  }: RequestOtpLoginCommand): Promise<OtpDispatchResponseDto> {
    const found = await this.users.findLoginCandidate(dto.username);
    const candidate = canSignInWithCode(found) ? found : undefined;

    const result = await this.dataSource.transaction(
      async (manager): Promise<IssuedOtp> =>
        this.otp.issue(manager, {
          subjectKey: loginOtpSubjectKey(dto.username, candidate),
          purpose: OtpPurpose.login,
          userId: candidate?.id ?? null,
          ip,
        }),
    );

    if (candidate)
      this.otp.dispatch(candidate.phone, result.code, OtpPurpose.login);
    return OtpDispatchResponseDto.of(result);
  }
}
