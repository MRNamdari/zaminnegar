import type { QueryScope } from '../../auth/access/query-scope';
import type { AuditLogQueryDto } from '../dto/audit-log-query.dto';

export class ListAuditLogsQuery {
  constructor(
    public readonly dto: AuditLogQueryDto,
    /** The log entries the caller may read. */
    public readonly scope: QueryScope,
  ) {}
}
