
import { IMultiPolygon } from '../interfaces/geometry.interface';

export interface TileCoordinate {
  z: number;
  x: number; // Esri row
  y: number; // Esri column
}

const MAX_LATITUDE = 85.05112878;

function longitudeToTileX(lon: number, zoom: number): number {
  const n = 2 ** zoom;
  return Math.floor(((lon + 180) / 360) * n);
}

function latitudeToTileY(lat: number, zoom: number): number {
  const n = 2 ** zoom;

  const latitude = Math.max(
    -MAX_LATITUDE,
    Math.min(MAX_LATITUDE, lat),
  );

  const radians = (latitude * Math.PI) / 180;

  return Math.floor(
    ((1 -
      Math.asinh(Math.tan(radians)) / Math.PI) /
      2) *
      n,
  );
}

export function geometryToTiles(
  geometry: IMultiPolygon,
  zoom: number,
): TileCoordinate[] {
  if (!Number.isInteger(zoom) || zoom < 0 || zoom > 19) {
    throw new Error('Invalid zoom level');
  }

  const positions = geometry.coordinates.flat(2);

  if (positions.length === 0) {
    return [];
  }

  const longitudes = positions.map(([lon]) => lon);
  const latitudes = positions.map(([, lat]) => lat);

  const minLon = Math.min(...longitudes);
  const maxLon = Math.max(...longitudes);
  const minLat = Math.min(...latitudes);
  const maxLat = Math.max(...latitudes);

  const minX = longitudeToTileX(minLon, zoom);
  const maxX = longitudeToTileX(maxLon, zoom);

  const minY = latitudeToTileY(maxLat, zoom);
  const maxY = latitudeToTileY(minLat, zoom);

  const tiles: TileCoordinate[] = [];

  for (let column = minX; column <= maxX; column++) {
    for (let row = minY; row <= maxY; row++) {
      tiles.push({
        z: zoom,

        // Esri uses row / column.
        x: row,
        y: column,
      });
    }
  }

  return tiles;
}
