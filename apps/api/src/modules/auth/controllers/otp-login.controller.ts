import {
  Body,
  Controller,
  Header,
  Headers,
  HttpCode,
  HttpStatus,
  Ip,
  Post,
  Res,
} from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import {
  ApiAcceptedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { FastifyReply } from 'fastify';
import { RequestOtpLoginCommand } from '../commands/request-otp-login.command';
import type { SessionResult } from '../commands/session-result';
import { VerifyOtpLoginCommand } from '../commands/verify-otp-login.command';
import {
  ApiBadRequestErrors,
  ApiErrorResponse,
} from '../decorators/api-error-responses.decorator';
import { Public } from '../decorators/access.decorators';
import { OtpDispatchResponseDto } from '../dto/otp-dispatch-response.dto';
import { OtpLoginRequestDto } from '../dto/otp-login-request.dto';
import { OtpLoginVerifyDto } from '../dto/otp-login-verify.dto';
import { SessionResponseDto } from '../dto/session-response.dto';
import { SessionCookieService } from '../services/session-cookie.service';

const SET_COOKIE_HEADER = {
  'Set-Cookie': {
    description: 'The HTTP-only session cookie',
    schema: { type: 'string' },
  },
} as const;

/**
 * Sign-in with a one-time code only: no password. It sits next to the password sign-in (`POST /auth/login`), and
 * both end in the same session cookie. Owners use this flow: their first code login also verifies their phone.
 */
@ApiTags('auth')
@Controller('auth/login/otp')
export class OtpLoginController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly cookies: SessionCookieService,
  ) {}

  @Post('request')
  @Public()
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({
    summary: 'Request a sign-in code',
    description:
      'Sends a code to the primary phone of the account with this username. The answer is the same whether or not the account exists or may sign in.',
  })
  @ApiAcceptedResponse({ type: OtpDispatchResponseDto })
  @ApiBadRequestErrors()
  @ApiErrorResponse(
    429,
    'Code requested too often (`OTP_COOLDOWN`, `OTP_RATE_LIMITED`)',
  )
  async request(
    @Body() dto: OtpLoginRequestDto,
    @Ip() ip: string,
  ): Promise<OtpDispatchResponseDto> {
    return this.commandBus.execute<
      RequestOtpLoginCommand,
      OtpDispatchResponseDto
    >(new RequestOtpLoginCommand(dto, ip || null));
  }

  @Post('verify')
  @Public()
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({
    summary: 'Sign in with the code sent by SMS',
    description:
      'Sets the session cookie and ends any previous session of this account. Wrong codes count against the account and lock it for a while after too many (`OTP_LOGIN_MAX_FAILED_ATTEMPTS`, `OTP_LOGIN_LOCKOUT_SECONDS`). For an owner account whose phone is not verified yet, a correct code verifies it.',
  })
  @ApiOkResponse({ type: SessionResponseDto, headers: SET_COOKIE_HEADER })
  @ApiBadRequestErrors(
    'Invalid request, or the code is wrong, expired or used (`INVALID_OTP`)',
  )
  @ApiErrorResponse(429, 'Too many wrong codes (`OTP_ATTEMPTS_EXCEEDED`)')
  async verify(
    @Body() dto: OtpLoginVerifyDto,
    @Ip() ip: string,
    @Headers('user-agent') userAgent: string | undefined,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<SessionResponseDto> {
    const { session, user } = await this.commandBus.execute<
      VerifyOtpLoginCommand,
      SessionResult
    >(
      new VerifyOtpLoginCommand(dto, {
        userAgent: userAgent ?? null,
        ip: ip || null,
      }),
    );
    this.cookies.write(reply, session.token, session.cookieMaxAgeMs);
    return SessionResponseDto.of({
      user,
      idleExpiresAt: session.idleExpiresAt,
      absoluteExpiresAt: session.absoluteExpiresAt,
    });
  }
}
