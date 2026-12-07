import { IncomingHttpHeaders } from 'node:http';
import { TileCoordinate } from '../domain/tile-coordinate';
import { StoredTile, TileProvider, TileStorage } from '../domain/tile.types';
import { TileProviderError } from '../errors/provider-failure.error';
import { TileNotFoundError } from '../errors/tile-not-found.error';

export interface TileResult extends StoredTile {
  readonly cache: 'HIT' | 'MISS';
}

/** Cache lookup, then a locked, double-checked upstream fetch on a miss. */
export async function readThroughTile(
  storage: TileStorage,
  provider: TileProvider,
  coordinate: TileCoordinate,
  requestHeaders: IncomingHttpHeaders = {},
): Promise<TileResult> {
  const cached = await storage.get(coordinate);
  if (cached) return { ...cached, cache: 'HIT' };
  return storage.withLock(coordinate, async () => {
    const secondRead = await storage.get(coordinate);
    if (secondRead) return { ...secondRead, cache: 'HIT' };
    if (await storage.isNegative(coordinate)) throw new TileNotFoundError();
    try {
      const buffer = await provider.fetch(coordinate, requestHeaders);
      await storage.put(coordinate, buffer);
      const saved = await storage.get(coordinate);
      if (!saved) throw new Error('Tile missing after cache write');
      return { ...saved, cache: 'MISS' as const };
    } catch (error) {
      if (error instanceof TileProviderError && error.failure === 'NOT_FOUND') {
        await storage.markNegative(coordinate);
        throw new TileNotFoundError();
      }
      throw error;
    }
  });
}
