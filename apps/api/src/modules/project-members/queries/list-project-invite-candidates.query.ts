import type { Principal } from '../../auth/auth.types';

export class ListProjectInviteCandidatesQuery {
  constructor(
    public readonly actor: Principal,
    public readonly projectId: string,
  ) {}
}
