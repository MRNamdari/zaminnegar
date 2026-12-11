import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { CqrsModule } from '@nestjs/cqrs';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ResourceAccessRegistry } from '../auth/access/resource-access';
import { auditAccess } from './audit.access';
import { AuditContextInterceptor } from './audit-context.interceptor';
import { AuditController } from './audit.controller';
import { AuditLog } from './entities/audit-log.entity';
import { ListAuditLogsHandler } from './queries/list-audit-logs.handler';
import { AuditLogRepository } from './repositories/audit-log.repository';

/**
 * Who changed what. The database does the recording (triggers; see the `AuditAndCreators` migration); this module
 * tells it who is acting (`AuditContextInterceptor`, `bindAuditContext`) and serves the log.
 */
@Module({
  imports: [CqrsModule, TypeOrmModule.forFeature([AuditLog])],
  controllers: [AuditController],
  providers: [
    ListAuditLogsHandler,
    AuditLogRepository,
    { provide: APP_INTERCEPTOR, useClass: AuditContextInterceptor },
  ],
})
export class AuditModule {
  constructor(registry: ResourceAccessRegistry) {
    registry.register(auditAccess);
  }
}
