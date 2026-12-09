import { QueryHandler, type IQueryHandler } from '@nestjs/cqrs';
import {
  UserRepository,
  type LoginCandidate,
} from '../../users/repositories/user.repository';
import { LoginMethodsResponseDto } from '../dto/login-methods-response.dto';
import { canSignInWithCode } from '../commands/request-otp-login.handler';
import { DetermineLoginMethodsQuery } from './determine-login-methods.query';

export function loginMethodsFor(
  candidate: LoginCandidate | undefined,
): LoginMethodsResponseDto {
  return {
    passwordAvailable: candidate !== undefined && !candidate.otpLoginOnly,
    otpAvailable: canSignInWithCode(candidate),
  };
}

@QueryHandler(DetermineLoginMethodsQuery)
export class DetermineLoginMethodsHandler implements IQueryHandler<
  DetermineLoginMethodsQuery,
  LoginMethodsResponseDto
> {
  constructor(private readonly users: UserRepository) {}

  async execute({
    username,
  }: DetermineLoginMethodsQuery): Promise<LoginMethodsResponseDto> {
    const candidate = await this.users.findLoginCandidate(username);
    return loginMethodsFor(candidate);
  }
}
