import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import type { PaginatedResult } from '@/common/utils/paginate';
import { Action } from '../../auth/permissions';
import type { TicketMessage } from '../entities/ticket-message.entity';
import { TicketNotFoundError } from '../errors';
import { TicketMessageRepository } from '../repositories/ticket-message.repository';
import { TicketRepository } from '../repositories/ticket.repository';
import { TicketAccessService } from '../services/ticket-access.service';
import { GetTicketMessagesQuery } from './get-ticket-messages.query';

@QueryHandler(GetTicketMessagesQuery)
export class GetTicketMessagesHandler implements IQueryHandler<GetTicketMessagesQuery, PaginatedResult<TicketMessage>> {
  constructor(
    private readonly tickets: TicketRepository,
    private readonly messages: TicketMessageRepository,
    private readonly access: TicketAccessService,
  ) {}

  /** Whoever may read the ticket reads all of its conversation, a page at a time. */
  async execute({ actor, ticketId, page }: GetTicketMessagesQuery): Promise<PaginatedResult<TicketMessage>> {
    const ticket = await this.tickets.findById(ticketId);
    if (!ticket) throw new TicketNotFoundError(ticketId);
    const { ownerUserId } = await this.access.assertCan(actor, Action.read, ticket);
    const result = await this.messages.findPage(ticketId, page);
    for (const message of result.items) message.fromOwner = message.senderId === ownerUserId;
    return result;
  }
}
