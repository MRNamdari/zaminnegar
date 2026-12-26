import { ApiProperty } from '@nestjs/swagger';
import { DocumentStatus } from '@/common/enums/document-status.enum';
import type { TicketMessage } from '../entities/ticket-message.entity';

/**
 * A document on a message: what it takes to show it. Never the file path or the hash. The file itself is downloaded
 * from `GET /documents/:id/file`, under the document permissions (a reader of the ticket who may not read documents
 * gets the metadata only).
 */
export class TicketAttachmentResponseDto {
  @ApiProperty({ format: 'uuid' }) documentId!: string;
  @ApiProperty() title!: string;
  @ApiProperty({ description: 'The name the file had when it was uploaded' }) fileName!: string;
  @ApiProperty({ example: 'application/pdf' }) mimeType!: string;
  @ApiProperty({ description: 'Size in bytes' }) sizeBytes!: number;
  @ApiProperty({ enum: DocumentStatus, enumName: 'DocumentStatus', description: 'Where the document is in its review' }) status!: DocumentStatus;
}

export class TicketMessageResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid' }) ticketId!: string;
  @ApiProperty({ format: 'uuid', description: 'The user account that wrote it' }) senderId!: string;
  @ApiProperty({ description: 'Whether the owner of the ticket wrote it (otherwise a staff member did)' }) fromOwner!: boolean;
  @ApiProperty() content!: string;
  @ApiProperty({ type: [TicketAttachmentResponseDto], description: 'Documents deleted since are not listed' }) attachments!: TicketAttachmentResponseDto[];
  @ApiProperty() createdAt!: Date;

  static from(message: TicketMessage): TicketMessageResponseDto {
    return Object.assign(new TicketMessageResponseDto(), {
      id: message.id,
      ticketId: message.ticketId,
      senderId: message.senderId,
      fromOwner: message.fromOwner === true,
      content: message.content,
      attachments: (message.attachments ?? []).flatMap((link) =>
        link.document
          ? [
              Object.assign(new TicketAttachmentResponseDto(), {
                documentId: link.document.id,
                title: link.document.title,
                fileName: link.document.fileName,
                mimeType: link.document.mimeType,
                sizeBytes: link.document.sizeBytes,
                status: link.document.status,
              }),
            ]
          : [],
      ),
      createdAt: message.createdAt,
    });
  }
}
