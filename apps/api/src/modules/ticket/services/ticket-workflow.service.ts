import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { TicketStatus } from '@/common/enums/ticket-status.enum';
import type { Principal } from '../../auth/auth.types';
import { PermissionDeniedError } from '../../auth/errors/permission-denied.error';
import { Action } from '../../auth/permissions';
import type { Ticket } from '../entities/ticket.entity';
import { InvalidTicketTransitionError, TicketClosedError, TicketNotFoundError } from '../errors';
import { TicketRepository } from '../repositories/ticket.repository';
import { canTransition, isClosed } from '../ticket-status.rules';
import { TicketAccessService } from './ticket-access.service';

/** What staff do with a ticket's status; closing is the status change to CLOSED. */
@Injectable()
export class TicketWorkflowService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly tickets: TicketRepository,
    private readonly access: TicketAccessService,
  ) {}

  /**
   * Works on the locked ticket, so what is decided (who, from which status) is what is written. Only staff change a
   * ticket's status: the owner of the ticket may not, whatever else they hold. A closed ticket never changes again,
   * and `closed_at` is set exactly when the ticket is closed.
   */
  changeStatus(actor: Principal, id: string, to: TicketStatus): Promise<Ticket> {
    return this.dataSource.transaction(async (manager) => {
      const ticket = await this.tickets.findByIdForUpdate(id, manager);
      if (!ticket) throw new TicketNotFoundError(id);

      const { isOwn } = await this.access.assertCan(actor, Action.update, ticket, manager);
      if (isOwn) throw new PermissionDeniedError();
      if (isClosed(ticket.status)) throw new TicketClosedError(id);
      if (!canTransition(ticket.status, to)) throw new InvalidTicketTransitionError(ticket.status, to);

      ticket.status = to;
      ticket.closedAt = to === TicketStatus.CLOSED ? new Date() : null;
      return this.tickets.save(ticket, manager);
    });
  }
}
