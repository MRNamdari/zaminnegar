import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsEnum, IsOptional, IsString, IsUUID, Length } from 'class-validator';
import { PaginationQueryDto } from '@/common/dto/pagination-query.dto';
import { TicketStatus } from '@/common/enums/ticket-status.enum';
import { TicketSubject } from '@/common/enums/ticket-subject.enum';

export class TicketQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  projectId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  parcelId?: string;

  @ApiPropertyOptional({ enum: TicketStatus, enumName: 'TicketStatus' })
  @IsOptional()
  @IsEnum(TicketStatus)
  status?: TicketStatus;

  @ApiPropertyOptional({ enum: TicketSubject, enumName: 'TicketSubject' })
  @IsOptional()
  @IsEnum(TicketSubject)
  subject?: TicketSubject;

  @ApiPropertyOptional({type: 'string', description: 'title of ticket'})
  @IsOptional()
  @IsString()
  @Length(3,100)
  title?:string;

  @ApiPropertyOptional({
    type: Boolean,
    description:
      'Only the tickets the caller opened as an owner, newest first. Without it: every ticket the caller may read, most recently active first ' +
      '(for staff, the other owners\' tickets; for an owner, their own).',
  })
  @IsOptional()
  @Transform(({ value }) => (value === 'true' || value === true ? true : value === 'false' || value === false ? false : value))
  @IsBoolean()
  mine?: boolean;
}
