import type { Principal } from '../../auth/auth.types';

export class GetTicketQuery {
  constructor(
    public readonly actor: Principal,
    public readonly id: string,
  ) {}
}
