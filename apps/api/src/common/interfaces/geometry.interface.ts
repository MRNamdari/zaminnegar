/** `[longitude, latitude]` in WGS 84 (GeoJSON order). */
export type Position = [longitude: number, latitude: number];

/** A GeoJSON MultiPolygon: polygons → rings → positions. Rings are closed (first == last). */
export interface IMultiPolygon {
  type: 'MultiPolygon';
  coordinates: Position[][][];
}

/** A GeoJSON Point in WGS 84 (EPSG:4326), `[longitude, latitude]`. */
export interface IPoint {
  type: 'Point';
  coordinates: Position;
}
