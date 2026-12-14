import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import sharp from 'sharp';
import type { FastifyRequest } from 'fastify';

import { GetTileQuery } from './queries/get-tile.query';
import { TileResult } from './queries/get-tile.handler';
import { MergeTileItemDto } from './dto/merge-tiles.dto';

const TILE_SIZE = 256;
const MAX_MOSAIC_SIZE = 100 * TILE_SIZE;

@Injectable()
export class TilesMergeService {
  constructor(private readonly queryBus: QueryBus) {}

  async merge(
    tiles: MergeTileItemDto[],
    headers: FastifyRequest['headers'],
  ): Promise<Buffer> {
    if (!tiles.length) {
      throw new BadRequestException('At least one tile is required');
    }

    const zoom = tiles[0].z;

    if (tiles.some((tile) => tile.z !== zoom)) {
      throw new BadRequestException('All tiles must have the same zoom level');
    }

    const uniqueTiles = new Map<string, MergeTileItemDto>();

    for (const tile of tiles) {
      const key = `${tile.x}:${tile.y}`;

      if (uniqueTiles.has(key)) {
        throw new BadRequestException(`Duplicate tile coordinates: ${key}`);
      }

      uniqueTiles.set(key, tile);
    }

    const tileList = [...uniqueTiles.values()];

    const minRow = Math.min(...tileList.map((tile) => tile.x));
    const maxRow = Math.max(...tileList.map((tile) => tile.x));
    const minColumn = Math.min(...tileList.map((tile) => tile.y));
    const maxColumn = Math.max(...tileList.map((tile) => tile.y));

    const width = (maxColumn - minColumn + 1) * TILE_SIZE;
    const height = (maxRow - minRow + 1) * TILE_SIZE;

    const mosaicTileCount = (maxColumn - minColumn + 1) * (maxRow - minRow + 1);

    if (mosaicTileCount > 100) {
      throw new BadRequestException('Requested tile mosaic is too large');
    }

    if (width > MAX_MOSAIC_SIZE || height > MAX_MOSAIC_SIZE) {
      throw new BadRequestException('Requested tile mosaic is too large');
    }

    try {
      // Fetch tiles through the existing CQRS/cache pipeline.
      const results = await Promise.all(
        tileList.map(async (tile) => {
          const result = await this.queryBus.execute<GetTileQuery, TileResult>(
            new GetTileQuery(tile.z, tile.x, tile.y, headers),
          );

          return {
            tile,
            buffer: result.buffer,
          };
        }),
      );

      const compositeLayers: sharp.OverlayOptions[] = [];

      for (const { tile, buffer } of results) {
        const metadata = await sharp(buffer).metadata();

        if (!metadata.width || !metadata.height) {
          throw new BadRequestException(
            `Invalid tile image: ${tile.x}/${tile.y}`,
          );
        }

        // Normalize tile dimensions before composing.
        const normalizedBuffer = await sharp(buffer)
          .resize(TILE_SIZE, TILE_SIZE)
          .webp({
            quality: 75,
            effort: 6
          })
          .toBuffer();

        compositeLayers.push({
          input: normalizedBuffer,
          left: (tile.y - minColumn) * TILE_SIZE,
          top: (tile.x - minRow) * TILE_SIZE,
        });
      }

      return await sharp({
        create: {
          width,
          height,
          channels: 4,
          background: {
            r: 0,
            g: 0,
            b: 0,
            alpha: 0,
          },
        },
      })
        .composite(compositeLayers)
        .png()
        .toBuffer();
    } catch (error) {
      if (
        error instanceof BadRequestException ||
        error instanceof InternalServerErrorException
      ) {
        throw error;
      }

      throw new InternalServerErrorException('Failed to merge satellite tiles');
    }
  }
}
