import { HttpService } from '@nestjs/axios';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import { IncomingHttpHeaders } from 'node:http';
import tilesConfig from '../config';
import { TileCoordinate } from '../domain/tile-coordinate';
import { getForwardedHeaders } from './forwarded-headers';
import { HttpTileProvider } from './http-tile.provider';

@Injectable()
export class EsriTileProvider extends HttpTileProvider {
  protected readonly logger = new Logger(EsriTileProvider.name);
  protected readonly label = 'Esri';

  constructor(
    http: HttpService,
    @Inject(tilesConfig.KEY) private readonly tiles: ConfigType<typeof tilesConfig>,
  ) {
    super(http, tiles);
  }

  protected buildUrl(coordinate: TileCoordinate): string {
    return `${this.tiles.upstreamUrl}/${coordinate.upstreamPath}`;
  }

  protected buildHeaders(
    requestHeaders: IncomingHttpHeaders,
  ): Record<string, string> {
    return getForwardedHeaders(requestHeaders);
  }
}
