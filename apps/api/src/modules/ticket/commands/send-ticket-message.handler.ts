import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DataSource } from 'typeorm';
import { Action } from '../../auth/permissions';
import type { TicketMessage } from '../entities/ticket-message.entity';
import { TicketClosedError, TicketNotFoundError } from '../errors';
import { TicketMessageRepository } from '../repositories/ticket-message.repository';
import { TicketRepository } from '../repositories/ticket.repository';
import { TicketAccessService } from '../services/ticket-access.service';
import { TicketAttachmentService } from '../services/ticket-attachment.service';
import { isClosed } from '../ticket-status.rules';
import { normalizeMessageContent } from '../utils/message-content';
import { SendTicketMessageCommand } from './send-ticket-message.command';

@CommandHandler(SendTicketMessageCommand)
export class SendTicketMessageHandler implements ICommandHandler<SendTicketMessageCommand, TicketMessage> {
  constructor(
    private readonly dataSource: DataSource,
    private readonly tickets: TicketRepository,
    private readonly messages: TicketMessageRepository,
    private readonly access: TicketAccessService,
    private readonly attachments: TicketAttachmentService,
  ) {}

  /** Returns the message with its attachments. */
  async execute({ actor, ticketId, input }: SendTicketMessageCommand): Promise<TicketMessage> {
    const content = normalizeMessageContent(input.content);

    return this.dataSource.transaction(async (manager) => {
      // The lock comes first: a close (or a status change) that got here before us is seen below, and one that comes
      // after waits until this message is committed.
      const ticket = await this.tickets.findByIdForUpdate(ticketId, manager);
      if (!ticket) throw new TicketNotFoundError(ticketId);

      // The owner of the ticket answers with `update` on their own, staff with `update` on others'. Both are decided
      // on the locked row; so is "closed", which is a conflict to everyone who may see the ticket.
      const { isOwn } = await this.access.assertCan(actor, Action.update, ticket, manager);
      if (isClosed(ticket.status)) throw new TicketClosedError(ticketId);

      const documents = await this.attachments.resolve(actor, ticket, isOwn, input.documentIds ?? [], manager);
      const message = await this.messages.save(this.messages.build({ ticketId, senderId: actor.user.id, content }), manager);
      message.attachments = await this.messages.attach(message.id, documents, manager);
      await this.tickets.touch(ticketId, manager);
      message.fromOwner = isOwn;
      return message;
    });
  }
}
