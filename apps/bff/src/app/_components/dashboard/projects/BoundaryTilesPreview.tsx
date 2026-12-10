
'use client';

import { useEffect, useState } from 'react';

interface BoundaryTilesPreviewProps {
  boundaryId: string;
  zoom?: number;
}

interface BoundaryTile {
  z: number;
  x: number; // Esri row
  y: number; // Esri column
  url: string;
}

interface BoundaryGeometry {
  type: 'Polygon' | 'MultiPolygon';
  coordinates: number[][][] | number[][][][];
}

interface BoundaryResponse {
  geometry?: Partial<BoundaryGeometry>;
}

interface TilesResponse {
  tiles: BoundaryTile[];
}

const TILE_SIZE = 256;
const MAX_LATITUDE = 85.05112878;

function getGlobalPixelCoordinates(
  longitude: number,
  latitude: number,
  zoom: number,
) {
  const scale = TILE_SIZE * 2 ** zoom;

  const lat = Math.max(
    -MAX_LATITUDE,
    Math.min(MAX_LATITUDE, latitude),
  );

  const sinLatitude = Math.sin((lat * Math.PI) / 180);

  return {
    x: ((longitude + 180) / 360) * scale,
    y:
      (0.5 -
        Math.log((1 + sinLatitude) / (1 - sinLatitude)) /
          (4 * Math.PI)) *
      scale,
  };
}

function getPolygonCoordinates(
  geometry: BoundaryGeometry,
): number[][][][] {
  if (geometry.type === 'Polygon') {
    return [geometry.coordinates as number[][][]];
  }

  return geometry.coordinates as number[][][][];
}

function createPolygonPath(
  geometry: BoundaryGeometry,
  zoom: number,
  minColumn: number,
  minRow: number,
): string {
  const polygons = getPolygonCoordinates(geometry);

  return polygons
    .flatMap((polygon) =>
      polygon.map((ring) => {
        const points = ring.map(([longitude, latitude]) => {
          const pixel = getGlobalPixelCoordinates(
            longitude,
            latitude,
            zoom,
          );

          return {
            x: pixel.x - minColumn * TILE_SIZE,
            y: pixel.y - minRow * TILE_SIZE,
          };
        });

        if (!points.length) return '';

        return (
          points
            .map(
              (point, index) =>
                `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`,
            )
            .join(' ') + ' Z'
        );
      }),
    )
    .filter(Boolean)
    .join(' ');
}

export default function BoundaryTilesPreview({
  boundaryId,
  zoom = 18,
}: BoundaryTilesPreviewProps) {
  const [imageUrl, setImageUrl] = useState<string>();
  const [polygonPath, setPolygonPath] = useState<string>();
  const [imageSize, setImageSize] = useState<{
    width: number;
    height: number;
  }>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();

  useEffect(() => {
    if (!boundaryId) {
      setLoading(false);
      setError('Boundary ID is missing');
      return;
    }

    const controller = new AbortController();
    let objectUrl: string | undefined;

    async function fetchPreview() {
      try {
        setLoading(true);
        setError(undefined);
        setImageUrl(undefined);
        setPolygonPath(undefined);
        setImageSize(undefined);

        // 1. Fetch boundary geometry
        const boundaryResponse = await fetch(
          `/api/boundaries/${boundaryId}`,
          { signal: controller.signal },
        );

        if (!boundaryResponse.ok) {
          throw new Error('Failed to fetch boundary');
        }

        const boundary: BoundaryResponse =
          await boundaryResponse.json();

        const geometry = boundary.geometry;

        if (
          !geometry ||
          !geometry.coordinates ||
          !['Polygon', 'MultiPolygon'].includes(geometry.type ?? '')
        ) {
          throw new Error('Invalid boundary geometry');
        }

        // 2. Fetch required tiles
        const tilesResponse = await fetch(
          `/api/boundaries/${boundaryId}/tiles/snapshot?zoom=${zoom}`,
          { signal: controller.signal },
        );

        if (!tilesResponse.ok) {
          throw new Error('Failed to fetch boundary tiles');
        }

        const tilesData: TilesResponse = await tilesResponse.json();
        const tiles = tilesData.tiles;

        if (!tiles?.length) {
          throw new Error('No tiles found for this boundary');
        }

        // 3. Calculate mosaic bounds
        const minRow = Math.min(...tiles.map((tile) => tile.x));
        const maxRow = Math.max(...tiles.map((tile) => tile.x));
        const minColumn = Math.min(...tiles.map((tile) => tile.y));
        const maxColumn = Math.max(...tiles.map((tile) => tile.y));

        const width = (maxColumn - minColumn + 1) * TILE_SIZE;
        const height = (maxRow - minRow + 1) * TILE_SIZE;

        // 4. Merge tiles using Sharp on the backend
        const mergeResponse = await fetch('/api/tiles/merge', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ tiles }),
          signal: controller.signal,
        });

        if (!mergeResponse.ok) {
          throw new Error('Failed to merge satellite tiles');
        }

        const blob = await mergeResponse.blob();

        if (!blob.type.startsWith('image/')) {
          throw new Error('Invalid merged image response');
        }

        objectUrl = URL.createObjectURL(blob);

        // 5. Generate SVG polygon path
        const path = createPolygonPath(
          geometry as BoundaryGeometry,
          zoom,
          minColumn,
          minRow,
        );

        setImageSize({ width, height });
        setPolygonPath(path);
        setImageUrl(objectUrl);
      } catch (err) {
        if (controller.signal.aborted) return;

        setError(
          err instanceof Error
            ? err.message
            : 'Something went wrong',
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchPreview();

    return () => {
      controller.abort();

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [boundaryId, zoom]);

  return (
    <div className="w-full overflow-hidden rounded-xl border border-gray-200 bg-gray-100 dark:border-gray-700 dark:bg-gray-900">
      {loading && (
        <div className="flex h-64 items-center justify-center">
          Loading satellite image...
        </div>
      )}

      {error && !loading && (
        <div className="flex h-64 items-center justify-center text-red-500">
          {error}
        </div>
      )}

      {imageUrl && imageSize && !loading && !error && (
        <div className="relative w-full">
          <img
            src={imageUrl}
            alt="Satellite image"
            className="block h-auto w-full"
          />

          {polygonPath && (
            <svg
              viewBox={`0 0 ${imageSize.width} ${imageSize.height}`}
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              <path
                d={polygonPath}
                fill="rgba(34, 197, 94, 0.15)"
                fillRule="evenodd"
                stroke="#22c55e"
                strokeWidth="2"
                vectorEffect="non-scaling-stroke"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </div>
      )}
    </div>
  );
}
