import type { Principal } from '../../auth/auth.types';

export class RevokeProjectRoleCommand {
  constructor(
    public readonly actor: Principal,
    public readonly projectId: string,
    public readonly userId: string,
  ) {}
}
