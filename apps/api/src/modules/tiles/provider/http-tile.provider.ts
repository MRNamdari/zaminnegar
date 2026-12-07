import { HttpService } from '@nestjs/axios';
import { Logger } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import { IncomingHttpHeaders } from 'node:http';
import { firstValueFrom } from 'rxjs';
import tilesConfig from '../config';
import { TileCoordinate } from '../domain/tile-coordinate';
import { getTileImageContentType } from '../domain/tile-image';
import { TileProvider } from '../domain/tile.types';
import { TileProviderError } from '../errors/provider-failure.error';

/**
 * Shared upstream fetching: retries with backoff, a circuit breaker, status
 * mapping and image validation. Subclasses supply the URL, headers and which
 * HTTP statuses mean "this tile does not exist".
 */
export abstract class HttpTileProvider implements TileProvider {
  protected abstract readonly logger: Logger;
  protected abstract readonly label: string;
  /** HTTP statuses that mean the tile does not exist upstream. */
  protected readonly notFoundStatuses: readonly number[] = [404];
  private failures = 0;
  private circuitOpenedAt = 0;

  protected constructor(
    private readonly http: HttpService,
    private readonly config: ConfigType<typeof tilesConfig>,
  ) {}

  protected abstract buildUrl(coordinate: TileCoordinate): string;
  protected abstract buildHeaders(
    requestHeaders: IncomingHttpHeaders,
  ): Record<string, string>;

  async fetch(
    coordinate: TileCoordinate,
    requestHeaders: IncomingHttpHeaders = {},
  ): Promise<Buffer> {
    if (this.failures >= this.config.circuitThreshold) {
      if (Date.now() - this.circuitOpenedAt < this.config.circuitResetMs)
        throw new TileProviderError(
          'CIRCUIT_OPEN',
          'Upstream circuit breaker is open',
          true,
        );
      this.failures = 0;
    }
    let lastError: unknown;
    for (let attempt = 0; attempt <= this.config.upstreamRetries; attempt++) {
      try {
        const response = await firstValueFrom(
          this.http.get<ArrayBuffer>(this.buildUrl(coordinate), {
            responseType: 'arraybuffer',
            timeout: this.config.upstreamTimeoutMs,
            validateStatus: () => true,
            headers: this.buildHeaders(requestHeaders),
          }),
        );
        if (this.notFoundStatuses.includes(response.status))
          throw new TileProviderError('NOT_FOUND', 'Tile does not exist');
        if (response.status === 429)
          throw new TileProviderError(
            'RATE_LIMITED',
            'Upstream rate limited the request',
            true,
          );
        if (response.status < 200 || response.status >= 300)
          throw new TileProviderError(
            'UNAVAILABLE',
            `Upstream returned HTTP ${response.status}`,
            response.status >= 500,
          );
        const contentType = String(
          response.headers['content-type'] ?? '',
        ).toLowerCase();
        const buffer = Buffer.from(response.data);
        const imageContentType = getTileImageContentType(buffer);
        if (!imageContentType || contentType !== imageContentType)
          throw new TileProviderError(
            'INVALID_RESPONSE',
            'Upstream response was not a valid 256x256 PNG or JPEG',
          );
        this.failures = 0;
        return buffer;
      } catch (error) {
        lastError = error;
        if (error instanceof TileProviderError && !error.retryable) {
          if (error.failure === 'NOT_FOUND') throw error;
          if (error.failure === 'INVALID_RESPONSE') throw error;
        }
        if (attempt < this.config.upstreamRetries)
          await new Promise((resolve) =>
            setTimeout(
              resolve,
              Math.min(2000, 200 * 2 ** attempt) +
                Math.floor(Math.random() * 150),
            ),
          );
      }
    }
    this.failures += 1;
    if (this.failures >= this.config.circuitThreshold)
      this.circuitOpenedAt = Date.now();
    this.logger.error(`${this.label} tile request failed after retries`);
    if (lastError instanceof TileProviderError) throw lastError;
    throw new TileProviderError(
      'TIMEOUT',
      'Unable to retrieve tile from upstream',
      true,
    );
  }
}
