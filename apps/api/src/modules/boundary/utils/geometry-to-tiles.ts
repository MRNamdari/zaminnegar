import { IMultiPolygon } from '../../../common/interfaces/geometry.interface';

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

  const latitude = Math.max(-MAX_LATITUDE, Math.min(MAX_LATITUDE, lat));

  const radians = (latitude * Math.PI) / 180;

  return Math.floor(((1 - Math.asinh(Math.tan(radians)) / Math.PI) / 2) * n);
}

function expandTileRange(
  min: number,
  max: number,
  targetSize: number,
  tileCount: number,
): [number, number] {
  const padding = targetSize - (max - min + 1);
  let expandedMin = min - Math.floor(padding / 2);
  let expandedMax = max + Math.ceil(padding / 2);

  if (expandedMin < 0) {
    expandedMax -= expandedMin;
    expandedMin = 0;
  }

  if (expandedMax >= tileCount) {
    expandedMin -= expandedMax - (tileCount - 1);
    expandedMax = tileCount - 1;
  }

  return [expandedMin, expandedMax];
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

  const tileCount = 2 ** zoom;
  const boundedMinX = Math.max(0, Math.min(tileCount - 1, minX));
  const boundedMaxX = Math.max(0, Math.min(tileCount - 1, maxX));
  const boundedMinY = Math.max(0, Math.min(tileCount - 1, minY));
  const boundedMaxY = Math.max(0, Math.min(tileCount - 1, maxY));
  const squareSize = Math.max(
    boundedMaxX - boundedMinX + 1,
    boundedMaxY - boundedMinY + 1,
  );
  const [squareMinX, squareMaxX] = expandTileRange(
    boundedMinX,
    boundedMaxX,
    squareSize,
    tileCount,
  );
  const [squareMinY, squareMaxY] = expandTileRange(
    boundedMinY,
    boundedMaxY,
    squareSize,
    tileCount,
  );

  const tiles: TileCoordinate[] = [];

  for (let column = squareMinX; column <= squareMaxX; column++) {
    for (let row = squareMinY; row <= squareMaxY; row++) {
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
