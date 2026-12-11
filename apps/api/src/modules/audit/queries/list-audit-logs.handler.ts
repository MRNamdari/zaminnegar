import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import type { PaginatedResult } from '../../../common/utils/paginate';
import type { AuditLog } from '../entities/audit-log.entity';
import { AuditLogRepository } from '../repositories/audit-log.repository';
import { ListAuditLogsQuery } from './list-audit-logs.query';

@QueryHandler(ListAuditLogsQuery)
export class ListAuditLogsHandler implements IQueryHandler<ListAuditLogsQuery, PaginatedResult<AuditLog>> {
  constructor(private readonly logs: AuditLogRepository) {}

  execute({ dto, scope }: ListAuditLogsQuery): Promise<PaginatedResult<AuditLog>> {
    return this.logs.findPage(dto, scope);
  }
}
