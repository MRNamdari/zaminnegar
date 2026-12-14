import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';

import { GetTileHandler } from './queries/get-tile.handler';
import {
  ELEVATION_TILE_PROVIDER,
  ELEVATION_TILE_STORAGE,
  TILE_PROVIDER,
  TILE_STORAGE,
} from './domain/tile.types';
import { ImageryTileStorage } from './storage/imagery-tile.storage';
import { ElevationTileStorage } from './storage/elevation-tile.storage';
import { ElevationTileProvider } from './provider/elevation-tile.provider';
import { GetElevationTileHandler } from './queries/get-elevation-tile.handler';
import { TilesController } from './tiles.controller';
import { EsriTileProvider } from './provider/esri-tile.provider';
import { TilesMergeService } from './tiles-merge.service';

@Module({
  imports: [CqrsModule, HttpModule],
  controllers: [TilesController],
  providers: [
    GetTileHandler,
    GetElevationTileHandler,
    TilesMergeService,
    ImageryTileStorage,
    ElevationTileStorage,
    EsriTileProvider,
    ElevationTileProvider,
    { provide: TILE_STORAGE, useExisting: ImageryTileStorage },
    { provide: TILE_PROVIDER, useExisting: EsriTileProvider },
    { provide: ELEVATION_TILE_STORAGE, useExisting: ElevationTileStorage },
    { provide: ELEVATION_TILE_PROVIDER, useExisting: ElevationTileProvider },
  ],
  exports: [TilesMergeService],
})
export class TilesModule {}
