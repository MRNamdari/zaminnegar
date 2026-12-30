/**
 * SQL for the arithmetic mean of the unique vertices in a boundary's GeoJSON rings.
 * The final point of each closed ring duplicates its first point, so it is excluded.
 */
export const boundaryLocationSql = (ownerAlias: string): string => `
  SELECT json_build_object(
    'type', 'Point',
    'coordinates', json_build_array(AVG(ST_X(dumped.geom)), AVG(ST_Y(dumped.geom)))
  )
  FROM "boundaries" "location_boundary"
  CROSS JOIN LATERAL ST_DumpPoints("location_boundary"."geometry") AS dumped(path, geom)
  WHERE "location_boundary"."id" = ${ownerAlias}."boundary_id"
    AND dumped.path[3] < CASE
      WHEN dumped.path[2] = 1 THEN ST_NPoints(
        ST_ExteriorRing(ST_GeometryN("location_boundary"."geometry", dumped.path[1]))
      )
      ELSE ST_NPoints(
        ST_InteriorRingN(
          ST_GeometryN("location_boundary"."geometry", dumped.path[1]),
          dumped.path[2] - 1
        )
      )
    END
`;
