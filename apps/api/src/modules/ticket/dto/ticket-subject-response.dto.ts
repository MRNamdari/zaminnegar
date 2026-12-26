import { ApiProperty } from '@nestjs/swagger';
import { TicketSubject } from '@/common/enums/ticket-subject.enum';
import { TICKET_SUBJECT_LABELS } from '../ticket.subjects';

export class TicketSubjectResponseDto {
  @ApiProperty({ enum: TicketSubject, enumName: 'TicketSubject', description: 'What the API takes and gives' })
  value!: TicketSubject;

  @ApiProperty({ description: 'What to show' })
  label!: string;

  static all(): TicketSubjectResponseDto[] {
    return Object.values(TicketSubject).map((value) => Object.assign(new TicketSubjectResponseDto(), { value, label: TICKET_SUBJECT_LABELS[value] }));
  }
}
