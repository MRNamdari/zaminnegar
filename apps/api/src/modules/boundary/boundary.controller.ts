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
  Req,
  Res,
} from '@nestjs/common';
import type { QueryScope } from '../auth/access/query-scope';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import {
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiProduces,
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
import { GetBoundaryTilesQueryDto } from './dto/get-boundary-tiles-query.dto';
import { geometryToTiles } from '@/modules/boundary/utils/geometry-to-tiles';
import { TilesMergeService } from '../tiles/tiles-merge.service';
import { FastifyRequest, FastifyReply } from 'fastify';
import { createBoundarySnapshotSvg } from './utils/boundary-snapshot';
import { BoundarySnapshotResponseDto } from './dto/boundary-snapshot-response.dto';
import { BoundaryLocationResponseDto } from './dto/boundary-location-response.dto';
import { boundaryLocation } from './utils/boundary-location';

@ApiTags('boundaries')
@ApiSessionAuth()
@Controller('boundaries')
export class BoundaryController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
    private readonly tilesMergeService: TilesMergeService,
  ) {}

  @Post()
  @RequirePermission(Resource.boundary, Action.create, { scope: 'body' })
  @ApiOperation({
    summary: 'Create a boundary',
    description:
      'Creates a draft boundary; it becomes a region, block or parcel outline when one is created with its boundaryId',
  })
  @ApiCreatedResponse({
    type: BoundaryResponseDto,
    description: 'The created boundary',
  })
  async create(@Body() dto: CreateBoundaryDto): Promise<BoundaryResponseDto> {
    const entity = await this.commandBus.execute<
      CreateBoundaryCommand,
      Boundary
    >(new CreateBoundaryCommand(dto));
    return BoundaryResponseDto.from(entity);
  }

  @Get()
  @RequirePermission(Resource.boundary, Action.read, { scope: 'query' })
  @ApiOperation({
    summary: 'List boundaries',
    description:
      'Returns a paginated list of boundaries. Results can be filtered by project and name.',
  })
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
  @RequirePermission(Resource.boundary, Action.read, {scope: 'query'})
  @ApiOperation({
    summary: 'Get boundary satellite snapshot with polygon overlay',
    description:
      'Returns the merged satellite image and SVG path data for the boundary at the requested zoom level.',
  })
  @ApiParam({
    name: 'id',
    type: String,
    format: 'uuid',
    description: 'Boundary identifier',
  })
  @ApiOkResponse({
    type: BoundarySnapshotResponseDto,
    description: 'The satellite snapshot image and boundary overlay path data',
  })
  async getBoundaryTiles(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: GetBoundaryTilesQueryDto,
    @Req() request: FastifyRequest,
    // @Res() reply: FastifyReply,
  ): Promise</*void*/ BoundarySnapshotResponseDto> {
    const boundary = await this.queryBus.execute<GetBoundaryQuery, Boundary>(
      new GetBoundaryQuery(id),
    );

    const tiles = geometryToTiles(boundary.geometry, query.zoom);

    const image = await this.tilesMergeService.merge(tiles, request.headers);

    /* const svg =*/ return await createBoundarySnapshotSvg(
      image,
      boundary.geometry.coordinates as [number, number][][][],
      query.zoom,
      tiles.map((tile) => tile.x),
      tiles.map((tile) => tile.y),
    );
    // return {
    //   content: svg.toString()
    // }
    // await reply
    //   .code(200)
    //   .headers({
    //     'Content-Type': 'image/svg+xml; charset=utf-8',
    //     'Content-Length': String(svg.length),
    //     'Cache-Control': 'private, max-age=300',
    //     'Content-Disposition': 'inline; filename="boundary-snapshot.svg"',
    //     'X-Content-Type-Options': 'nosniff',
    //   })
    //   .send(svg);
  }

  @Get(':id')
  @RequirePermission(Resource.boundary, Action.read)
  @ApiOperation({
    summary: 'Get a boundary by ID',
    description: 'Returns the boundary identified by the supplied UUID.',
  })
  @ApiParam({
    name: 'id',
    type: String,
    format: 'uuid',
    description: 'Boundary identifier',
  })
  @ApiOkResponse({
    type: BoundaryResponseDto,
    description: 'The requested boundary',
  })
  async get(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<BoundaryResponseDto> {
    const entity = await this.queryBus.execute<GetBoundaryQuery, Boundary>(
      new GetBoundaryQuery(id),
    );
    return BoundaryResponseDto.from(entity);
  }

  @Get(':id/location')
  @RequirePermission(Resource.boundary, Action.read)
  @ApiOperation({
    summary: 'Get the location of a boundary',
    description:
      'Returns a GeoJSON Point derived from the boundary vertex coordinates.',
  })
  @ApiParam({
    name: 'id',
    type: String,
    format: 'uuid',
    description: 'Boundary identifier',
  })
  @ApiOkResponse({
    type: BoundaryLocationResponseDto,
    description: 'The geographic location derived from the boundary',
  })
  async getLocation(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<BoundaryLocationResponseDto> {
    const boundary = await this.queryBus.execute<GetBoundaryQuery, Boundary>(
      new GetBoundaryQuery(id),
    );
    return BoundaryLocationResponseDto.from(boundaryLocation(boundary.geometry));
  }

  @Patch(':id')
  @RequirePermission(Resource.boundary, Action.update)
  @ApiOperation({
    summary: 'Update a boundary',
    description:
      'Partially updates a boundary. The project association cannot be changed.',
  })
  @ApiParam({
    name: 'id',
    type: String,
    format: 'uuid',
    description: 'Boundary identifier',
  })
  @ApiOkResponse({
    type: BoundaryResponseDto,
    description: 'The updated boundary',
  })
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
  @ApiOperation({
    summary: 'Delete a boundary',
    description: 'Permanently deletes the boundary identified by the supplied UUID.',
  })
  @ApiParam({
    name: 'id',
    type: String,
    format: 'uuid',
    description: 'Boundary identifier',
  })
  @ApiNoContentResponse()
  async remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.commandBus.execute<DeleteBoundaryCommand, void>(
      new DeleteBoundaryCommand(id),
    );
  }
}
