import type { StyleSpecification } from "maplibre-gl";

export type Basemap = "satellite";

/**
 * All tiles come from our own cached tile API (`TilesController`), never from third parties.
 *  - imagery:   {base}/{z}/{y}/{x}            (Esri row/column order)
 *  - elevation: {base}/elevation/{z}/{x}/{y}  (standard XYZ, Terrarium-encoded PNG)
 */
export function buildStyle(basemap: Basemap, tilesBaseUrl: string): StyleSpecification {
  const base = tilesBaseUrl.replace(/\/+$/, "");
  const elevationTiles = [`${base}/elevation/{z}/{x}/{y}`];
  const elevation = {
    type: "raster-dem",
    tiles: elevationTiles,
    tileSize: 256,
    maxzoom: 15, // = ELEVATION_TILE_MAX_ZOOM on the server; MapLibre overzooms above it
    encoding: "terrarium",
  } as const;

  return {
    version: 8,
    sources: {
      satellite: {
        type: "raster",
        tiles: [`${base}/{z}/{y}/{x}`],
        tileSize: 256,
        maxzoom: 19,
        attribution: "Esri, Maxar, Earthstar Geographics",
      },
      // Two sources over the same tiles: MapLibre recommends not sharing one DEM source
      // between `terrain` and `hillshade`.
      terrain: { ...elevation, attribution: "Terrain Tiles on AWS (Mapzen, NASA, USGS, and others)" },
      "hillshade-dem": elevation,
    },
    layers: [
      { id: "satellite", type: "raster", source: "satellite", layout: { visibility: basemap === "satellite" ? "visible" : "none" } },
      {
        id: "hillshade",
        type: "hillshade",
        source: "hillshade-dem",
        paint: { "hillshade-exaggeration": 0.5, "hillshade-shadow-color": "#000000", "hillshade-highlight-color": "#ffffff" },
      },
    ],
  };
}
