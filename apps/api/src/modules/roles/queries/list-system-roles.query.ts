import type { Principal } from '../../auth/auth.types';

export class ListSystemRolesQuery {
  constructor(public readonly actor: Principal) {}
}
