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
import type { QueryScope } from '../auth/access/query-scope';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { PaginatedResult } from '../../common/utils/paginate';
import { CreateBoundaryCommand } from './commands/create-boundary.command';
import { DeleteBoundaryCommand } from './commands/delete-boundary.command';
import { UpdateBoundaryCommand } from './commands/update-boundary.command';
import { CreateBoundaryDto } from './dto/create-boundary.dto';
import { BoundaryQueryDto } from './dto/boundary-query.dto';
import { BoundaryResponseDto } from './dto/boundary-response.dto';
import { UpdateBoundaryDto } from './dto/update-boundary.dto';
import { Boundary } from './entities/boundary.entity';
import { GetBoundaryQuery } from './queries/get-boundary.query';
import { ListBoundariesQuery } from './queries/list-boundaries.query';
import { ApiPaginatedResponse } from '@/common/decorators/api-paginated-response.decorator';
import { PaginatedResponseDto } from '@/common/dto/paginated-response.dto';
import {
  ApiSessionAuth,
  RequirePermission,
  AccessScope,
} from '../auth/decorators/access.decorators';
import { Resource, Action } from '../auth/permissions';
import { GetBoundaryTilesResponseDto } from './dto/get-boundary-tiles-response.dto';
import { GetBoundaryTilesQueryDto } from './dto/get-boundary-tiles-query.dto';
import { geometryToTiles } from '@/common/utils/geometry-to-tiles';

@ApiTags('boundaries')
@ApiSessionAuth()
@Controller('boundaries')
export class BoundaryController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Post()
  @RequirePermission(Resource.boundary, Action.create, { scope: 'body' })
  @ApiOperation({
    summary: 'Create a boundary',
    description:
      'Creates a draft boundary; it becomes a region, block or parcel outline when one is created with its boundaryId',
  })
  @ApiCreatedResponse({ type: BoundaryResponseDto })
  async create(@Body() dto: CreateBoundaryDto): Promise<BoundaryResponseDto> {
    const entity = await this.commandBus.execute<
      CreateBoundaryCommand,
      Boundary
    >(new CreateBoundaryCommand(dto));
    return BoundaryResponseDto.from(entity);
  }

  @Get()
  @RequirePermission(Resource.boundary, Action.read, { scope: 'query' })
  @ApiOperation({ summary: 'List boundaries' })
  @ApiPaginatedResponse(BoundaryResponseDto)
  async list(
    @Query() query: BoundaryQueryDto,
    @AccessScope() scope: QueryScope,
  ): Promise<PaginatedResponseDto<BoundaryResponseDto>> {
    const result = await this.queryBus.execute<
      ListBoundariesQuery,
      PaginatedResult<Boundary>
    >(new ListBoundariesQuery(query, scope));
    return PaginatedResponseDto.of(result, BoundaryResponseDto.from);
  }

  @Get(':id/tiles/snapshot')
  @ApiBearerAuth()
  @ApiTags('Boundaries')
  @RequirePermission(Resource.boundary, Action.read)
  @ApiOperation({
    summary: 'Get imagery tiles covering a boundary',
  })
  @ApiParam({
    name: 'id',
    type: String,
    format: 'uuid',
  })
  @ApiOkResponse({
    type: GetBoundaryTilesResponseDto,
  })
  async getBoundaryTiles(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: GetBoundaryTilesQueryDto,
  ): Promise<GetBoundaryTilesResponseDto> {
    const boundary = await this.queryBus.execute<GetBoundaryQuery, Boundary>(
      new GetBoundaryQuery(id),
    );

    const tiles = geometryToTiles(boundary.geometry, query.zoom);

    return {
      boundaryId: id,
      zoom: query.zoom,
      tiles: tiles.map((tile) => ({
        ...tile,
        url: `/tiles/${tile.z}/${tile.x}/${tile.y}`,
      })),
    };
  }

  @Get(':id')
  @RequirePermission(Resource.boundary, Action.read)
  @ApiOperation({ summary: 'Get a boundary by id' })
  @ApiOkResponse({ type: BoundaryResponseDto })
  async get(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<BoundaryResponseDto> {
    const entity = await this.queryBus.execute<GetBoundaryQuery, Boundary>(
      new GetBoundaryQuery(id),
    );
    return BoundaryResponseDto.from(entity);
  }

  @Patch(':id')
  @RequirePermission(Resource.boundary, Action.update)
  @ApiOperation({ summary: 'Update a boundary' })
  @ApiOkResponse({ type: BoundaryResponseDto })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateBoundaryDto,
  ): Promise<BoundaryResponseDto> {
    const entity = await this.commandBus.execute<
      UpdateBoundaryCommand,
      Boundary
    >(new UpdateBoundaryCommand(id, dto));
    return BoundaryResponseDto.from(entity);
  }

  @Delete(':id')
  @RequirePermission(Resource.boundary, Action.delete)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a boundary' })
  @ApiNoContentResponse()
  async remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.commandBus.execute<DeleteBoundaryCommand, void>(
      new DeleteBoundaryCommand(id),
    );
  }
}
