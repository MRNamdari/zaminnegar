import { Inject } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { createHash } from 'node:crypto';
import tilesConfig from '../config';
import { TileCoordinate } from '../domain/tile-coordinate';
import {
  TILE_PROVIDER,
  TILE_STORAGE,
  TileProvider,
  TileStorage,
} from '../domain/tile.types';
import { GetTileQuery } from './get-tile.query';
import { readThroughTile, TileResult } from './read-through-tile';

export type { TileResult } from './read-through-tile';

@QueryHandler(GetTileQuery)
export class GetTileHandler implements IQueryHandler<GetTileQuery, TileResult> {
  constructor(
    @Inject(TILE_STORAGE) private readonly storage: TileStorage,
    @Inject(TILE_PROVIDER) private readonly provider: TileProvider,
    @Inject(tilesConfig.KEY)
    private readonly config: ConfigType<typeof tilesConfig>,
  ) {}
  async execute(query: GetTileQuery): Promise<TileResult> {
    const coordinate = TileCoordinate.create(
      query.z,
      query.x,
      query.y,
      this.config.maxZoom,
    );
    return readThroughTile(
      this.storage,
      this.provider,
      coordinate,
      query.requestHeaders,
    );
  }
}
export const tileEtag = (buffer: Buffer): string =>
  `"${createHash('sha256').update(buffer).digest('hex')}"`;
