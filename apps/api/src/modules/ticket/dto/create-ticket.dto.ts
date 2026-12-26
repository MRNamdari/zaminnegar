import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsUUID } from 'class-validator';
import { TicketSubject } from '@/common/enums/ticket-subject.enum';
import { AttachedDocuments, MessageContent } from './ticket-text';

/**
 * The owner is the caller, never a field: a ticket is opened for the caller's own share in the parcel. `content` is
 * the first message of the ticket.
 */
export class CreateTicketDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  projectId!: string;

  @ApiProperty({ format: 'uuid', description: 'A parcel of the project in which the caller holds a share' })
  @IsUUID()
  parcelId!: string;

  @ApiProperty({ enum: TicketSubject, enumName: 'TicketSubject' })
  @IsEnum(TicketSubject)
  subject!: TicketSubject;

  @MessageContent('What the owner asks: the first message of the ticket')
  content!: string;

  @AttachedDocuments()
  documentIds?: string[];
}
