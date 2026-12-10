
import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Req,
  Res,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiProduces,
  ApiTags,
} from '@nestjs/swagger';
import type { FastifyReply, FastifyRequest } from 'fastify';

import { GetTileQuery } from './queries/get-tile.query';
import { GetElevationTileQuery } from './queries/get-elevation-tile.query';
import { TileParamsDto } from './dto/tile-params.dto';
import { MergeTilesDto } from './dto/merge-tiles.dto';
import { TileResult } from './queries/get-tile.handler';
import { getTileImageContentType } from './domain/tile-image';
import { TilesMergeService } from './tiles-merge.service';
import { Public } from '@/modules/auth/decorators/access.decorators';

@ApiTags('Tiles')
@Controller('tiles')
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
export class TilesController {
  constructor(
    private readonly queryBus: QueryBus,
    private readonly tilesMergeService: TilesMergeService,
  ) {}

  @Public()
  @Post('merge')
  @ApiOperation({
    summary: 'Merge satellite map tiles into a single PNG image',
  })
  @ApiProduces('image/png')
  @ApiOkResponse({ description: 'Merged satellite image' })
  async mergeTiles(
    @Body() body: MergeTilesDto,
    @Req() request: FastifyRequest,
    @Res() reply: FastifyReply,
  ): Promise<void> {
    const buffer = await this.tilesMergeService.merge(
      body.tiles,
      request.headers,
    );

    await reply
      .code(200)
      .headers({
        'Content-Type': 'image/png',
        'Content-Length': String(buffer.length),
        'Cache-Control': 'private, max-age=300',
        'Content-Disposition': 'inline; filename="tiles-preview.png"',
        'X-Content-Type-Options': 'nosniff',
      })
      .send(buffer);
  }

  @Public()
  @Get(':z/:x/:y')
  @ApiOperation({
    summary: 'Get an Esri World Imagery map tile',
    description:
      'Returns a cached 256x256 PNG or JPEG tile. On a cache miss, request headers are forwarded to Esri except credentials and hop-by-hop headers.',
  })
  @ApiParam({ name: 'z', type: Number, example: 12 })
  @ApiParam({
    name: 'x',
    type: Number,
    example: 1205,
    description: 'Esri tile row (second path coordinate)',
  })
  @ApiParam({
    name: 'y',
    type: Number,
    example: 1539,
    description: 'Esri tile column (third path coordinate)',
  })
  @ApiProduces('image/png', 'image/jpeg')
  @ApiOkResponse({ description: 'PNG or JPEG map tile' })
  @ApiNotFoundResponse({ description: 'Tile does not exist' })
  async getTile(
    @Param() params: TileParamsDto,
    @Req() request: FastifyRequest,
    @Res() reply: FastifyReply,
  ): Promise<void> {
    const result = await this.queryBus.execute<GetTileQuery, TileResult>(
      new GetTileQuery(params.z, params.x, params.y, request.headers),
    );

    await this.send(result, request, reply);
  }

  @Public()
  @Get('elevation/:z/:x/:y')
  @ApiOperation({
    summary: 'Get a Terrarium-encoded elevation tile',
    description:
      'Returns a cached 256x256 PNG whose pixels encode elevation in metres as (R * 256 + G + B / 256) - 32768. Standard XYZ addressing (x = column, y = row). Zoom is limited to ELEVATION_TILE_MAX_ZOOM (default 15).',
  })
  @ApiParam({ name: 'z', type: Number, example: 10 })
  @ApiParam({ name: 'x', type: Number, example: 536, description: 'Tile column' })
  @ApiParam({ name: 'y', type: Number, example: 358, description: 'Tile row' })
  @ApiProduces('image/png')
  @ApiOkResponse({ description: 'Terrarium PNG elevation tile' })
  @ApiNotFoundResponse({ description: 'Tile does not exist' })
  async getElevationTile(
    @Param() params: TileParamsDto,
    @Req() request: FastifyRequest,
    @Res() reply: FastifyReply,
  ): Promise<void> {
    const result = await this.queryBus.execute<
      GetElevationTileQuery,
      TileResult
    >(new GetElevationTileQuery(params.z, params.x, params.y));

    await this.send(result, request, reply);
  }

  private async send(
    result: TileResult,
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<void> {
    const contentType = getTileImageContentType(result.buffer);

    if (!contentType) {
      throw new Error('Cached tile has an unsupported image format');
    }

    const maxAge = 86400;

    reply.headers({
      'Content-Type': contentType,
      'Content-Length': String(result.buffer.length),
      'Cache-Control': `public, max-age=${maxAge}, stale-while-revalidate=3600`,
      ETag: result.etag,
      'Last-Modified': result.modifiedAt.toUTCString(),
      'X-Tile-Cache': result.cache,
      'X-Content-Type-Options': 'nosniff',
    });

    if (request.headers['if-none-match'] === result.etag) {
      await reply.code(304).send();
      return;
    }

    const since = request.headers['if-modified-since'];

    if (
      since &&
      Number.isFinite(Date.parse(since)) &&
      result.modifiedAt.getTime() <= Date.parse(since) + 999
    ) {
      await reply.code(304).send();
      return;
    }

    await reply.code(200).send(result.buffer);
  }
}
