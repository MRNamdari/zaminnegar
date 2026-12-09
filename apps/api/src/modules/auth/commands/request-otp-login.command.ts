import type { OtpLoginRequestDto } from '../dto/otp-login-request.dto';

export class RequestOtpLoginCommand {
  constructor(
    public readonly dto: OtpLoginRequestDto,
    public readonly ip: string | null,
  ) {}
}
