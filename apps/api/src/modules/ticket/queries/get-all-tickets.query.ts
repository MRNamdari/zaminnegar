import type { Principal } from '../../auth/auth.types';
import type { TicketListFilter } from '../repositories/ticket.repository';

/** Every ticket the caller may read (staff: other owners' tickets), most recently active first. */
export class GetAllTicketsQuery {
  constructor(
    public readonly actor: Principal,
    public readonly filter: TicketListFilter,
  ) {}
}
