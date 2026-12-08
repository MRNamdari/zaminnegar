import type { Principal } from '../../auth/auth.types';

export class ListProjectRolesQuery {
  constructor(
    public readonly actor: Principal,
    public readonly projectId: string,
  ) {}
}
