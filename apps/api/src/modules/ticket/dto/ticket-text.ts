import { applyDecorators } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { ArrayMaxSize, ArrayUnique, IsArray, IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { TICKET_MAX_ATTACHMENTS, TICKET_MESSAGE_MAX_LENGTH } from '../ticket.constants';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

/** The text of a message: required, trimmed, and not blank (checked again by the commands, which also refuse invisible spaces). */
export const MessageContent = (description: string) =>
  applyDecorators(
    ApiProperty({ maxLength: TICKET_MESSAGE_MAX_LENGTH, description }),
    Transform(trim),
    IsString(),
    IsNotEmpty(),
    MaxLength(TICKET_MESSAGE_MAX_LENGTH),
  );

/** Documents uploaded beforehand (`POST /parcels/:parcelId/documents`) for the ticket's parcel and owner, by the sender. */
export const AttachedDocuments = () =>
  applyDecorators(
    ApiPropertyOptional({
      type: [String],
      format: 'uuid',
      maxItems: TICKET_MAX_ATTACHMENTS,
      description:
        'Ids of documents to attach. Each must be for the ticket\'s parcel and owner, uploaded by you, and not deleted. ' +
        'Upload them first with `POST /parcels/:parcelId/documents`.',
    }),
    IsOptional(),
    IsArray(),
    ArrayMaxSize(TICKET_MAX_ATTACHMENTS),
    ArrayUnique(),
    IsUUID('all', { each: true }),
  );
