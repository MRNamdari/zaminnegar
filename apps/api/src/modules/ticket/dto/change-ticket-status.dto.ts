import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { TicketStatus } from '@/common/enums/ticket-status.enum';

export class ChangeTicketStatusDto {
  @ApiProperty({
    enum: TicketStatus,
    enumName: 'TicketStatus',
    description:
      'OPEN -> IN_PROGRESS, WAITING_FOR_OWNER, RESOLVED, CLOSED. IN_PROGRESS -> WAITING_FOR_OWNER, RESOLVED, CLOSED. ' +
      'WAITING_FOR_OWNER -> IN_PROGRESS, RESOLVED, CLOSED. RESOLVED -> CLOSED. CLOSED is final.',
  })
  @IsEnum(TicketStatus)
  status!: TicketStatus;
}
