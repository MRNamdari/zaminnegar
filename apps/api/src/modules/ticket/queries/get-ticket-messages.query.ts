import type { Principal } from '../../auth/auth.types';

export class GetTicketMessagesQuery {
  constructor(
    public readonly actor: Principal,
    public readonly ticketId: string,
    public readonly page: { page: number; limit: number },
  ) {}
}
