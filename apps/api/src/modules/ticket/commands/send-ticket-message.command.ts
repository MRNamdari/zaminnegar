import type { Principal } from '../../auth/auth.types';

export interface SendTicketMessageInput {
  content: string;
  documentIds?: readonly string[];
}

/** The owner of the ticket, or staff who may answer tickets, adds a message. The sender is the caller. */
export class SendTicketMessageCommand {
  constructor(
    public readonly actor: Principal,
    public readonly ticketId: string,
    public readonly input: SendTicketMessageInput,
  ) {}
}
