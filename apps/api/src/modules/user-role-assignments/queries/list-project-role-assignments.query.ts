import type { Principal } from '../../auth/auth.types';

export class ListProjectRoleAssignmentsQuery {
  constructor(
    public readonly actor: Principal,
    public readonly projectId: string,
  ) {}
}
