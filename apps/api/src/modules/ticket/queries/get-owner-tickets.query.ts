import type { Principal } from '../../auth/auth.types';
import type { TicketListFilter } from '../repositories/ticket.repository';

/** The tickets the caller opened as an owner, newest first: what an owner sees, and what a staff member who is also an owner sees of their own. */
export class GetOwnerTicketsQuery {
  constructor(
    public readonly actor: Principal,
    public readonly filter: TicketListFilter,
  ) {}
}
