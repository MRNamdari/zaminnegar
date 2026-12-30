import type { IPoint, IMultiPolygon, Position } from '@/common/interfaces/geometry.interface';

/**
 * Returns the arithmetic mean of the unique vertex positions in a boundary.
 * The repeated closing position of a GeoJSON ring is not counted as a separate vertex.
 */
export function boundaryLocation(geometry: IMultiPolygon): IPoint {
  let longitudeTotal = 0;
  let latitudeTotal = 0;
  let vertexCount = 0;

  for (const polygon of geometry.coordinates) {
    for (const ring of polygon) {
      const vertices =
        ring.length > 1 &&
        ring[0][0] === ring[ring.length - 1][0] &&
        ring[0][1] === ring[ring.length - 1][1]
          ? ring.slice(0, -1)
          : ring;

      for (const [longitude, latitude] of vertices) {
        longitudeTotal += longitude;
        latitudeTotal += latitude;
        vertexCount++;
      }
    }
  }

  if (vertexCount === 0) {
    throw new RangeError('Boundary geometry has no points');
  }

  const coordinates: Position = [
    longitudeTotal / vertexCount,
    latitudeTotal / vertexCount,
  ];

  return { type: 'Point', coordinates };
}
