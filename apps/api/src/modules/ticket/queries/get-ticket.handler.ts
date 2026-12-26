import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { Action } from '../../auth/permissions';
import type { Ticket } from '../entities/ticket.entity';
import { TicketNotFoundError } from '../errors';
import { TicketRepository } from '../repositories/ticket.repository';
import { TicketAccessService } from '../services/ticket-access.service';
import { GetTicketQuery } from './get-ticket.query';

@QueryHandler(GetTicketQuery)
export class GetTicketHandler implements IQueryHandler<GetTicketQuery, Ticket> {
  constructor(
    private readonly tickets: TicketRepository,
    private readonly access: TicketAccessService,
  ) {}

  async execute({ actor, id }: GetTicketQuery): Promise<Ticket> {
    const ticket = await this.tickets.findDetailById(id);
    if (!ticket) throw new TicketNotFoundError(id);
    await this.access.assertCan(actor, Action.read, ticket);
    return ticket;
  }
}
