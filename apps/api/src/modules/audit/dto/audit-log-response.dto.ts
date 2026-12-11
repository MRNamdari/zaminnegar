import { ApiProperty } from '@nestjs/swagger';
import { AuditAction } from '../../../common/enums/audit-action.enum';
import type { AuditLog } from '../entities/audit-log.entity';

export class AuditLogResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: Date;
  @ApiProperty({ format: 'uuid', nullable: true, description: 'Who made the change; null when nobody did through the API' })
  actorId!: string | null;
  @ApiProperty({ nullable: true, type: 'string' }) actorUsername!: string | null;
  @ApiProperty({ enum: AuditAction, enumName: 'AuditAction' }) action!: AuditAction;
  @ApiProperty() tableName!: string;
  @ApiProperty() recordId!: string;
  @ApiProperty({ format: 'uuid', nullable: true, description: 'The project the record belongs to, if any' })
  projectId!: string | null;
  @ApiProperty({
    type: 'object',
    additionalProperties: { type: 'object', properties: { old: {}, new: {} } },
    description: 'Per changed column `{ old, new }`; secrets are `[redacted]`, geometries an `md5:` fingerprint',
  })
  changes!: Record<string, { old?: unknown; new?: unknown }>;
  @ApiProperty({ format: 'uuid', nullable: true }) sessionId!: string | null;
  @ApiProperty({ nullable: true, type: 'string' }) ip!: string | null;
  @ApiProperty({ nullable: true, type: 'string' }) userAgent!: string | null;
  @ApiProperty({ nullable: true, type: 'string' }) requestId!: string | null;

  static from(log: AuditLog): AuditLogResponseDto {
    const dto = new AuditLogResponseDto();
    dto.id = log.id;
    dto.createdAt = log.createdAt;
    dto.actorId = log.actorId;
    dto.actorUsername = log.actorUsername ?? null;
    dto.action = log.action;
    dto.tableName = log.tableName;
    dto.recordId = log.recordId;
    dto.projectId = log.projectId;
    dto.changes = log.changes;
    dto.sessionId = log.sessionId;
    dto.ip = log.ip;
    dto.userAgent = log.userAgent;
    dto.requestId = log.requestId;
    return dto;
  }
}
