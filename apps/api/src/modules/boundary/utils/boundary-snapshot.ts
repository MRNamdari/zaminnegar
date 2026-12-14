
import { BadRequestException } from '@nestjs/common';

const TILE_SIZE = 256;
const MAX_MERCATOR_LAT = 85.0511287798066;

type Position = [number, number, ...number[]];
type MultiPolygonCoordinates = Position[][][];

function projectToWorldPixels(
  longitude: number,
  latitude: number,
  zoom: number,
): [number, number] {
  const scale = TILE_SIZE * 2 ** zoom;

  const lat = Math.max(
    -MAX_MERCATOR_LAT,
    Math.min(MAX_MERCATOR_LAT, latitude),
  );

  const sinLat = Math.sin((lat * Math.PI) / 180);

  const x = ((longitude + 180) / 360) * scale;

  const y =
    (0.5 -
      Math.log((1 + sinLat) / (1 - sinLat)) /
        (4 * Math.PI)) *
    scale;

  return [x, y];
}

function escapeAttribute(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&apos;',
    };

    return entities[char];
  });
}

export function createBoundarySnapshotSvg(
  image: Buffer,
  coordinates: MultiPolygonCoordinates,
  zoom: number,
  tileRows: number[],
  tileColumns: number[],
): Buffer {
  if (!coordinates.length || !tileRows.length || !tileColumns.length) {
    throw new BadRequestException('Invalid boundary snapshot geometry');
  }

  const minRow = Math.min(...tileRows);
  const minColumn = Math.min(...tileColumns);

  const width = (Math.max(...tileColumns) - minColumn + 1) * TILE_SIZE;
  const height = (Math.max(...tileRows) - minRow + 1) * TILE_SIZE;

  const paths = coordinates
    .flatMap((polygon) =>
      polygon.map((ring) => {
        if (!ring.length) return '';

        return (
          ring
            .map(([longitude, latitude], index) => {
              const [worldX, worldY] = projectToWorldPixels(
                longitude,
                latitude,
                zoom,
              );

              const x = worldX - minColumn * TILE_SIZE;
              const y = worldY - minRow * TILE_SIZE;

              return `${index === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`;
            })
            .join(' ') + ' Z'
        );
      }),
    )
    .filter(Boolean)
    .join(' ');

  const base64Image = image.toString('base64');



  const svg = `
    <svg
      xmlns="http://www.w3.org/2000/svg"
      xmlns:xlink="http://www.w3.org/1999/xlink"
      width="${width}"
      height="${height}"
      viewBox="0 0 ${width} ${height}"
    >
      <image
        x="0"
        y="0"
        width="${width}"
        height="${height}"
        href="data:image/webp;base64,${escapeAttribute(base64Image)}"
      />

      <path
        d="${paths}"
        fill="currentColor"
        fill-opacity="0.18"
        fill-rule="evenodd"
        stroke="currentColor"
        stroke-width="2.5"
        stroke-linejoin="round"
        stroke-linecap="round"
      />
    </svg>
  `;

  return Buffer.from(svg, 'utf8');
}
