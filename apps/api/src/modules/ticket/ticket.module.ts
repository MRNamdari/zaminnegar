import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ResourceAccessRegistry } from '../auth/access/resource-access';
import { DocumentModule } from '../document/document.module';
import { Owner } from '../owner/entities/owner.entity';
import { OwnerRepository } from '../owner/repositories/owner.repository';
import { ParcelModule } from '../parcel/parcel.module';
import { TicketCommandHandlers } from './commands';
import { TicketMessageDocument } from './entities/ticket-message-document.entity';
import { TicketMessage } from './entities/ticket-message.entity';
import { Ticket } from './entities/ticket.entity';
import { TicketQueryHandlers } from './queries';
import { TicketMessageRepository } from './repositories/ticket-message.repository';
import { TicketRepository } from './repositories/ticket.repository';
import { TicketAccessService } from './services/ticket-access.service';
import { TicketAttachmentService } from './services/ticket-attachment.service';
import { TicketWorkflowService } from './services/ticket-workflow.service';
import { ticketAccess } from './ticket.access';
import { TicketController } from './ticket.controller';

@Module({
  controllers: [TicketController],
  imports: [
    CqrsModule,
    TypeOrmModule.forFeature([Ticket, TicketMessage, TicketMessageDocument, Owner]),
    ParcelModule, // ParcelRepository, ParcelOwnershipRepository
    DocumentModule, // DocumentRepository: documents are uploaded through it and only referenced here
  ],
  providers: [
    TicketRepository,
    TicketMessageRepository,
    OwnerRepository,
    TicketAccessService,
    TicketAttachmentService,
    TicketWorkflowService,
    ...TicketCommandHandlers,
    ...TicketQueryHandlers,
  ],
})
export class TicketModule {
  constructor(registry: ResourceAccessRegistry) {
    registry.register(ticketAccess);
  }
}
