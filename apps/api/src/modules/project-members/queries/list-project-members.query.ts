import type { Principal } from '../../auth/auth.types';

export class ListProjectMembersQuery {
  constructor(
    public readonly actor: Principal,
    public readonly projectId: string,
  ) {}
}
