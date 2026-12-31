import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DataSource } from 'typeorm';
import { TicketStatus } from '@/common/enums/ticket-status.enum';
import { TicketSubject } from '@/common/enums/ticket-subject.enum';
import { ProjectMismatchError } from '@/common/errors/project-mismatch.error';
import { AccessPolicyService, projectAttributes } from '../../auth/abilities/access-policy.service';
import { Action, Resource } from '../../auth/permissions';
import { OwnerRepository } from '../../owner/repositories/owner.repository';
import { OwnershipNotFoundError } from '../../parcel/errors/ownership-not-found.error';
import { ParcelNotFoundError } from '../../parcel/errors/parcel-not-found.error';
import { ParcelOwnershipRepository } from '../../parcel/repositories/parcel-ownership.repository';
import { ParcelRepository } from '../../parcel/repositories/parcel.repository';
import type { Ticket } from '../entities/ticket.entity';
import { InvalidTicketSubjectError, TicketOwnerRequiredError } from '../errors';
import { TicketMessageRepository } from '../repositories/ticket-message.repository';
import { TicketRepository } from '../repositories/ticket.repository';
import { TicketAttachmentService } from '../services/ticket-attachment.service';
import {
  generateTrackingCode,
  isTrackingCodeUniqueViolation,
  TRACKING_CODE_MAX_ATTEMPTS,
} from '../utils/tracking-code';
import { normalizeMessageContent } from '../utils/message-content';
import { CreateTicketCommand } from './create-ticket.command';

@CommandHandler(CreateTicketCommand)
export class CreateTicketHandler implements ICommandHandler<CreateTicketCommand, Ticket> {
  constructor(
    private readonly dataSource: DataSource,
    private readonly tickets: TicketRepository,
    private readonly messages: TicketMessageRepository,
    private readonly parcels: ParcelRepository,
    private readonly ownerships: ParcelOwnershipRepository,
    private readonly owners: OwnerRepository,
    private readonly attachments: TicketAttachmentService,
    private readonly policy: AccessPolicyService,
  ) {}

  /** Returns the ticket with its first message (and that message's attachments) in `messages`. */
  async execute({ actor, input }: CreateTicketCommand): Promise<Ticket> {
    const content = normalizeMessageContent(input.content);
    if (!Object.values(TicketSubject).includes(input.subject)) throw new InvalidTicketSubjectError(input.subject);

    // The ticket is for the caller's own owner record in the project, found from the caller and never taken from the
    // request. Authorized first, so that a caller unrelated to the project learns nothing about its parcels.
    const owner = await this.owners.findByUser(input.projectId, actor.user.id);
    this.policy.assertCan(actor, Action.create, Resource.ticket, projectAttributes(Resource.ticket, input.projectId, owner !== null));
    if (!owner) throw new TicketOwnerRequiredError(input.projectId);

    const parcel = await this.parcels.findById(input.parcelId);
    if (!parcel) throw new ParcelNotFoundError(input.parcelId);
    if (parcel.projectId !== input.projectId) throw new ProjectMismatchError('parcel', parcel.id);
    if (!(await this.ownerships.find(parcel.id, owner.id))) throw new OwnershipNotFoundError(parcel.id, owner.id);

    for (let attempt = 1; attempt <= TRACKING_CODE_MAX_ATTEMPTS; attempt++) {
      try {
        return await this.dataSource.transaction(async (manager) => {
          const documents = await this.attachments.resolve(
            actor,
            { projectId: parcel.projectId, parcelId: parcel.id, ownerId: owner.id },
            true,
            input.documentIds ?? [],
            manager,
          );
          const ticket = await this.tickets.save(
            this.tickets.build({
              projectId: parcel.projectId,
              parcelId: parcel.id,
              ownerId: owner.id,
              subject: input.subject,
              title: input.title,
              status: TicketStatus.OPEN,
              closedAt: null,
              trackingCode: generateTrackingCode(),
            }),
            manager,
          );
          const message = await this.messages.save(this.messages.build({ ticketId: ticket.id, senderId: actor.user.id, content }), manager);
          message.attachments = await this.messages.attach(message.id, documents, manager);
          message.fromOwner = true;
          ticket.messages = [message];
          return ticket;
        });
      } catch (error) {
        if (!isTrackingCodeUniqueViolation(error)) throw error;
        if (attempt === TRACKING_CODE_MAX_ATTEMPTS) {
          throw new Error('Unable to allocate a unique ticket tracking code after repeated collisions', { cause: error });
        }
      }
    }

    throw new Error('Unable to allocate a unique ticket tracking code');
  }
}
