import type { Principal } from '../../auth/auth.types';

/** Staff close a ticket for good: it takes no more messages and is never reopened. */
export class CloseTicketCommand {
  constructor(
    public readonly actor: Principal,
    public readonly ticketId: string,
  ) {}
}
