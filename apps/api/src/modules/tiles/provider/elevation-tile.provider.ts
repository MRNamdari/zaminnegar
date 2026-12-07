import { HttpService } from '@nestjs/axios';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import tilesConfig from '../config';
import { TileCoordinate } from '../domain/tile-coordinate';
import { HttpTileProvider } from './http-tile.provider';

/**
 * Terrarium-encoded elevation tiles from the public AWS Terrain Tiles bucket:
 * https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png
 * Elevation in metres = (R * 256 + G + B / 256) - 32768
 */
@Injectable()
export class ElevationTileProvider extends HttpTileProvider {
  protected readonly logger = new Logger(ElevationTileProvider.name);
  protected readonly label = 'Elevation';
  // S3 answers 403 (not 404) for keys that do not exist in this bucket.
  protected override readonly notFoundStatuses = [403, 404] as const;

  constructor(
    http: HttpService,
    @Inject(tilesConfig.KEY) private readonly tiles: ConfigType<typeof tilesConfig>,
  ) {
    super(http, tiles);
  }

  protected buildUrl(coordinate: TileCoordinate): string {
    return `${this.tiles.elevationUpstreamUrl}/${coordinate.upstreamPath}.png`;
  }

  // Public bucket: browser headers (cookies, origin, referer, ...) are not
  // forwarded, which also keeps the S3 request identical for every client.
  protected buildHeaders(): Record<string, string> {
    return {};
  }
}
