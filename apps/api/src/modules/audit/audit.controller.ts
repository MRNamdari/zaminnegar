import { Controller, Get, Query } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PaginatedResponseDto } from '../../common/dto/paginated-response.dto';
import type { PaginatedResult } from '../../common/utils/paginate';
import type { QueryScope } from '../auth/access/query-scope';
import { AccessScope, ApiSessionAuth, RequirePermission } from '../auth/decorators/access.decorators';
import { Action, Resource } from '../auth/permissions';
import { AuditLogQueryDto } from './dto/audit-log-query.dto';
import { AuditLogResponseDto } from './dto/audit-log-response.dto';
import type { AuditLog } from './entities/audit-log.entity';
import { ListAuditLogsQuery } from './queries/list-audit-logs.query';
import { ApiPaginatedResponse } from '@/common/decorators/api-paginated-response.decorator';

@ApiTags('audit')
@ApiSessionAuth()
@Controller('audit-logs')
export class AuditController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get()
  @RequirePermission(Resource.audit, Action.read, { scope: 'query' })
  @ApiOperation({
    summary: 'List the changes users made to records',
    description:
      'Newest first. Which entries you see follows your `audit:read` permission: `any` (system roles) all of them, `others` those of other users in your projects, `own` the changes you made. Entries of records that belong to no project (accounts) are visible to system roles only.',
  })
  @ApiPaginatedResponse(AuditLogResponseDto)
  async list(
    @Query() query: AuditLogQueryDto,
    @AccessScope() scope: QueryScope,
  ): Promise<PaginatedResponseDto<AuditLogResponseDto>> {
    const result = await this.queryBus.execute<ListAuditLogsQuery, PaginatedResult<AuditLog>>(
      new ListAuditLogsQuery(query, scope),
    );
    return PaginatedResponseDto.of(result, AuditLogResponseDto.from);
  }
}
