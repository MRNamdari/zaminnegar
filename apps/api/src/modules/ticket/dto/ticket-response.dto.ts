import { ApiProperty } from '@nestjs/swagger';
import { TicketStatus } from '@/common/enums/ticket-status.enum';
import { TicketSubject } from '@/common/enums/ticket-subject.enum';
import type { TicketMessage } from '../entities/ticket-message.entity';
import type { Ticket } from '../entities/ticket.entity';
import { TicketMessageResponseDto } from './ticket-message-response.dto';

/**
 * A ticket without its conversation (`GET /tickets/:id/messages`): lists show how long it is, not what it says. The
 * names are there so that nobody has to look up a parcel or an owner to show a ticket; they are null where a
 * listing does not carry them (`projectName`).
 */
export class TicketResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid' }) projectId!: string;
  @ApiProperty({ type: String, nullable: true }) projectName!: string | null;
  @ApiProperty({ format: 'uuid' }) parcelId!: string;
  @ApiProperty({ type: String, nullable: true }) parcelName!: string | null;
  @ApiProperty({ format: 'uuid', description: 'The owner record the ticket is for' }) ownerId!: string;
  @ApiProperty({ type: String, nullable: true }) ownerName!: string | null;
  @ApiProperty({ type: String, pattern: '^[0-9]{8}$', example: '00482719' }) trackingCode!: string;
  @ApiProperty({ enum: TicketSubject, enumName: 'TicketSubject' }) subject!: TicketSubject;
  @ApiProperty({ type: String, required: true }) title!: string;
  @ApiProperty({ enum: TicketStatus, enumName: 'TicketStatus' }) status!: TicketStatus;
  @ApiProperty({ type: Date, nullable: true, description: 'Set when, and only when, the status is `CLOSED`' }) closedAt!: Date | null;
  @ApiProperty({ description: 'How many messages the conversation has' }) messageCount!: number;
  @ApiProperty() createdAt!: Date;
  @ApiProperty({ description: 'The last activity: a message or a change of status' }) updatedAt!: Date;

  static from(ticket: Ticket): TicketResponseDto {
    return Object.assign(new TicketResponseDto(), {
      id: ticket.id,
      projectId: ticket.projectId,
      projectName: ticket.project?.name ?? null,
      parcelId: ticket.parcelId,
      parcelName: ticket.ownership?.parcel?.name ?? null,
      ownerId: ticket.ownerId,
      ownerName: ticket.ownership?.owner?.name ?? null,
      trackingCode: ticket.trackingCode,
      subject: ticket.subject,
      title: ticket.title,
      status: ticket.status,
      closedAt: ticket.closedAt,
      messageCount: ticket.messageCount ?? 0,
      createdAt: ticket.createdAt,
      updatedAt: ticket.updatedAt,
    });
  }
}

export class CreateTicketResponseDto extends TicketResponseDto {
  @ApiProperty({ type: TicketMessageResponseDto, description: 'The request, as the first message of the ticket' }) firstMessage!: TicketMessageResponseDto;

  static of(ticket: Ticket, firstMessage: TicketMessage): CreateTicketResponseDto {
    return Object.assign(new CreateTicketResponseDto(), TicketResponseDto.from(ticket), { firstMessage: TicketMessageResponseDto.from(firstMessage) });
  }
}
