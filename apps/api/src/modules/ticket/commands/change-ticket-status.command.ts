import type { TicketStatus } from '@/common/enums/ticket-status.enum';
import type { Principal } from '../../auth/auth.types';

/** Staff move a ticket along (see `ticket-status.rules.ts`). Closing goes through `CloseTicketCommand`, but works here too. */
export class ChangeTicketStatusCommand {
  constructor(
    public readonly actor: Principal,
    public readonly ticketId: string,
    public readonly status: TicketStatus,
  ) {}
}
