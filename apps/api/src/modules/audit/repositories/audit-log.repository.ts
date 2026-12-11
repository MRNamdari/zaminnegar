import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { paginate, type PaginatedResult } from '../../../common/utils/paginate';
import { QueryScopeService, type QueryScope } from '../../auth/access/query-scope';
import type { AuditLogQueryDto } from '../dto/audit-log-query.dto';
import { AuditLog } from '../entities/audit-log.entity';

/** Read side of `audit_logs`; the table is written by triggers only. */
@Injectable()
export class AuditLogRepository {
  constructor(
    @InjectRepository(AuditLog) private readonly repository: Repository<AuditLog>,
    private readonly scopes: QueryScopeService,
  ) {}

  /** A page of the entries `scope` allows, newest first. */
  findPage(query: AuditLogQueryDto, scope: QueryScope): Promise<PaginatedResult<AuditLog>> {
    const qb = this.repository.createQueryBuilder('log');
    this.scopes.apply(qb, scope, 'log');
    if (query.projectId) qb.andWhere('log.projectId = :projectId', { projectId: query.projectId });
    if (query.tableName) qb.andWhere('log.tableName = :tableName', { tableName: query.tableName });
    if (query.recordId) qb.andWhere('log.recordId = :recordId', { recordId: query.recordId });
    if (query.actorId) qb.andWhere('log.actorId = :actorId', { actorId: query.actorId });
    if (query.action) qb.andWhere('log.action = :action', { action: query.action });
    if (query.from) qb.andWhere('log.createdAt >= :from', { from: query.from });
    if (query.to) qb.andWhere('log.createdAt < :to', { to: query.to });
    return paginate(qb.orderBy('log.createdAt', 'DESC').addOrderBy('log.id', 'ASC'), query);
  }
}
