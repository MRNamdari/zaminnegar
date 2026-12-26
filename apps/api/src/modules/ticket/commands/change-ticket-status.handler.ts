import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import type { Ticket } from '../entities/ticket.entity';
import { TicketWorkflowService } from '../services/ticket-workflow.service';
import { ChangeTicketStatusCommand } from './change-ticket-status.command';
import { CloseTicketCommand } from './close-ticket.command';
import { TicketStatus } from '@/common/enums/ticket-status.enum';

@CommandHandler(ChangeTicketStatusCommand)
export class ChangeTicketStatusHandler implements ICommandHandler<ChangeTicketStatusCommand, Ticket> {
  constructor(private readonly workflow: TicketWorkflowService) {}

  execute({ actor, ticketId, status }: ChangeTicketStatusCommand): Promise<Ticket> {
    return this.workflow.changeStatus(actor, ticketId, status);
  }
}

@CommandHandler(CloseTicketCommand)
export class CloseTicketHandler implements ICommandHandler<CloseTicketCommand, Ticket> {
  constructor(private readonly workflow: TicketWorkflowService) {}

  execute({ actor, ticketId }: CloseTicketCommand): Promise<Ticket> {
    return this.workflow.changeStatus(actor, ticketId, TicketStatus.CLOSED);
  }
}
