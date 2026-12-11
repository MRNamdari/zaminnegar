import type { Principal } from '../auth/auth.types';
import type { QueryScope } from '../auth/access/query-scope';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import {
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ApiPaginatedResponse } from '../../common/decorators/api-paginated-response.decorator';
import { PaginatedResponseDto } from '../../common/dto/paginated-response.dto';
import { PaginatedResult } from '../../common/utils/paginate';
import { ActiveProjectId, ApiSessionAuth, AccessScope, RequirePermission, CurrentPrincipal } from '../auth/decorators/access.decorators';
import { ApiErrorResponse } from '../auth/decorators/api-error-responses.decorator';
import { Action, Resource } from '../auth/permissions';
import { ParcelResponseDto } from '../parcel/dto/parcel-response.dto';
import { ListRegionParcelsQuery } from '../parcel/queries/list-region-parcels.query';
import {
  CreateRegionCommand,
  CreateRegionInput,
} from './commands/create-region.command';
import { DeleteRegionCommand } from './commands/delete-region.command';
import { UpdateRegionCommand } from './commands/update-region.command';
import { CreateRegionDto } from './dto/create-region.dto';
import { RegionDetailResponseDto } from './dto/region-detail-response.dto';
import { RegionQueryDto } from './dto/region-query.dto';
import { RegionResponseDto } from './dto/region-response.dto';
import { UpdateRegionDto } from './dto/update-region.dto';
import { Region } from './entities/region.entity';
import { GetRegionDetailQuery } from './queries/get-region-detail.query';
import { GetRegionQuery } from './queries/get-region.query';
import { ListRegionsQuery } from './queries/list-regions.query';
import { BlockResponseDto } from '../block/dto/block-response.dto';
import { ListRegionBlocksQuery } from '../block/queries/list-region-blocks.query';

@ApiTags('regions')
@ApiSessionAuth()
@Controller('regions')
export class RegionController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Post()
  @RequirePermission(Resource.region, Action.create, { scope: 'active' })
  @ApiOperation({
    summary: 'Create a region',
    description: 'Send geometry, or the boundaryId of a finished draft',
  })
  @ApiCreatedResponse({ type: RegionResponseDto })
  @ApiErrorResponse(409, 'No active project selected (`NO_ACTIVE_PROJECT`)')
  async create(
    @Body() dto: CreateRegionDto,
    @ActiveProjectId() projectId: string,
  ): Promise<RegionResponseDto> {
    const entity = await this.commandBus.execute<CreateRegionCommand, Region>(
      new CreateRegionCommand({ ...dto, projectId } as CreateRegionInput),
    );
    return RegionResponseDto.from(entity);
  }

  @Get()
  @RequirePermission(Resource.region, Action.read, { scope: 'query' })
  @ApiOperation({
    summary: 'List regions',
    description:
      'Each region carries the number of blocks and parcels it contains',
  })
  @ApiPaginatedResponse(RegionResponseDto)
  async list(
    @Query() query: RegionQueryDto,
    @AccessScope() scope: QueryScope,
  ): Promise<PaginatedResponseDto<RegionResponseDto>> {
    const result = await this.queryBus.execute<
      ListRegionsQuery,
      PaginatedResult<Region>
    >(new ListRegionsQuery(query, scope));
    return PaginatedResponseDto.of(result, RegionResponseDto.from);
  }

  @Get(':id')
  @RequirePermission(Resource.region, Action.read)
  @ApiOperation({ summary: 'Get a region by id' })
  @ApiOkResponse({ type: RegionResponseDto })
  async get(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<RegionResponseDto> {
    const entity = await this.queryBus.execute<GetRegionQuery, Region>(
      new GetRegionQuery(id),
    );
    return RegionResponseDto.from(entity);
  }

  @Get(':id/detail')
  @RequirePermission(Resource.region, Action.read)
  @ApiOperation({
    summary: 'Get a region with project, boundary, blocks and parcels',
  })
  @ApiOkResponse({ type: RegionDetailResponseDto })
  async getDetail(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentPrincipal() actor: Principal,
  ): Promise<RegionDetailResponseDto> {
    const entity = await this.queryBus.execute<GetRegionDetailQuery, Region>(
      new GetRegionDetailQuery(id, actor),
    );
    return RegionDetailResponseDto.from(entity);
  }

  @Patch(':id')
  @RequirePermission(Resource.region, Action.update)
  @ApiOperation({ summary: 'Update a region' })
  @ApiOkResponse({ type: RegionResponseDto })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateRegionDto,
  ): Promise<RegionResponseDto> {
    const entity = await this.commandBus.execute<UpdateRegionCommand, Region>(
      new UpdateRegionCommand(id, dto),
    );
    return RegionResponseDto.from(entity);
  }

  @Delete(':id')
  @RequirePermission(Resource.region, Action.delete)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a region' })
  @ApiNoContentResponse()
  async remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.commandBus.execute<DeleteRegionCommand, void>(
      new DeleteRegionCommand(id),
    );
  }

  @Get(':id/parcels')
  @RequirePermission(Resource.parcel, Action.read, { idOf: Resource.region })
  @ApiOperation({ summary: 'List the parcels a region contains' })
  @ApiOkResponse({ type: ParcelResponseDto, isArray: true })
  async listParcels(
    @Param('id', ParseUUIDPipe) id: string,
    @AccessScope() scope: QueryScope,
  ): Promise<ParcelResponseDto[]> {
    const region = await this.queryBus.execute<ListRegionParcelsQuery, Region>(
      new ListRegionParcelsQuery(id, scope),
    );
    return (region.parcels ?? []).map(ParcelResponseDto.from);
  }

  @Get(':id/blocks')
  @RequirePermission(Resource.block, Action.read, { idOf: Resource.region })
  @ApiOperation({ summary: 'List the blocks a region contains' })
  @ApiOkResponse({ type: BlockResponseDto, isArray: true })
  async listBlocks(
    @Param('id', ParseUUIDPipe) id: string,
    @AccessScope() scope: QueryScope,
  ): Promise<BlockResponseDto[]> {
    const region = await this.queryBus.execute<ListRegionBlocksQuery, Region>(
      new ListRegionBlocksQuery(id, scope),
    );
    return (region.blocks ?? []).map(BlockResponseDto.from);
  }
}
