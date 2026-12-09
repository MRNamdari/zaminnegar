import type { OtpLoginVerifyDto } from '../dto/otp-login-verify.dto';
import type { SessionClientInfo } from '../services/session.service';

export class VerifyOtpLoginCommand {
  constructor(
    public readonly dto: OtpLoginVerifyDto,
    public readonly client: SessionClientInfo,
  ) {}
}
