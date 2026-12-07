import { Inject, Injectable } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import tilesConfig from '../config';
import { FilesystemTileStorage } from './filesystem-tile.storage';

@Injectable()
export class ImageryTileStorage extends FilesystemTileStorage {
  constructor(
    @Inject(tilesConfig.KEY) config: ConfigType<typeof tilesConfig>,
  ) {
    super(config, config.cacheDir);
  }
}
