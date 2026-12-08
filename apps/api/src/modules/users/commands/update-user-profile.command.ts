import type { Principal } from '../../auth/auth.types';
import type { UpdateUserProfileDto } from '../dto/update-user-profile.dto';

export class UpdateUserProfileCommand {
  constructor(
    public readonly actor: Principal,
    public readonly userId: string,
    public readonly dto: UpdateUserProfileDto,
    public readonly ip: string | null,
  ) {}
}
