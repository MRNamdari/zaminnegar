import { ApiProperty } from '@nestjs/swagger';
import { Expose, plainToInstance } from 'class-transformer';
import { DocumentStatus } from '@/common/enums/document-status.enum';
import type { IDocument } from '@/common/interfaces/document.interface';

/** What the API says about a document. The file server path and the file hash are internal and never leave. */
export class DocumentResponseDto implements IDocument {
  @ApiProperty({ format: 'uuid' }) @Expose() id!: string;
  @ApiProperty({ format: 'uuid' }) @Expose() projectId!: string;
  @ApiProperty({ format: 'uuid' }) @Expose() parcelId!: string;
  @ApiProperty({ format: 'uuid' }) @Expose() ownerId!: string;
  @ApiProperty() @Expose() title!: string;
  @ApiProperty({ type: String, nullable: true }) @Expose() description!: string | null;
  @ApiProperty({ enum: DocumentStatus, enumName: 'DocumentStatus' }) @Expose() status!: DocumentStatus;
  @ApiProperty({ description: 'The name the file had when it was uploaded' }) @Expose() fileName!: string;
  @ApiProperty({ example: 'application/pdf' }) @Expose() mimeType!: string;
  @ApiProperty({ description: 'Size in bytes' }) @Expose() sizeBytes!: number;
  @ApiProperty({ type: String, nullable: true, description: 'Set when, and only when, the status is `rejected`' })
  @Expose()
  rejectionReason!: string | null;
  @ApiProperty({ type: String, format: 'uuid', nullable: true, description: 'Who made the last decision' })
  @Expose()
  reviewedById!: string | null;
  @ApiProperty({ type: Date, nullable: true }) @Expose() reviewedAt!: Date | null;
  @ApiProperty({ type: String, format: 'uuid', nullable: true }) @Expose() createdById!: string | null;
  @ApiProperty() @Expose() createdAt!: Date;
  @ApiProperty() @Expose() updatedAt!: Date;

  static from(document: IDocument): DocumentResponseDto {
    return plainToInstance(DocumentResponseDto, document, { excludeExtraneousValues: true });
  }
}
