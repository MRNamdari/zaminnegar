import type { Principal } from '../auth.types';
import type { RegisterUserDto } from '../dto/register-user.dto';

export class RegisterUserCommand {
  constructor(
    public readonly actor: Principal,
    public readonly dto: RegisterUserDto,
    public readonly ip: string | null,
    public readonly projectId: string,
  ) {}
}
