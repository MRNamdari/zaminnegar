type Position = [longitude: number, latitude: number];

type PolygonGeometry = {
  type: 'Polygon';
  coordinates: Position[][];
};

type MultiPolygonGeometry = {
  type: 'MultiPolygon';
  coordinates: Position[][][];
};

export function multiPolygonToPolygon(
  multiPolygon: MultiPolygonGeometry,
): PolygonGeometry {
  return {
    type: 'Polygon',
    coordinates: multiPolygon.coordinates.flat(),
  };
}

interface SvgPolygonProps {
  polygon: PolygonGeometry | MultiPolygonGeometry;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  width?: string;
  height?: string;
  className?: string;
}

type SvgPolygonData = SvgPolygonProps['polygon'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function toSvgPolygon(geometry: unknown): SvgPolygonData | undefined {
  if (
    !isRecord(geometry) ||
    !Array.isArray(geometry.coordinates) ||
    (geometry.type !== 'Polygon' && geometry.type !== 'MultiPolygon')
  ) {
    return undefined;
  }

  const toRing = (ring: unknown): Position[] | undefined => {
    if (!Array.isArray(ring)) return undefined;

    const positions: Position[] = [];
    for (const position of ring) {
      if (
        !Array.isArray(position) ||
        typeof position[0] !== 'number' ||
        typeof position[1] !== 'number'
      ) {
        return undefined;
      }
      positions.push([position[0], position[1]]);
    }

    return positions.length > 0 ? positions : undefined;
  };

  if (geometry.type === 'Polygon') {
    const rings: Position[][] = [];
    for (const ring of geometry.coordinates) {
      const positions = toRing(ring);
      if (!positions) return undefined;
      rings.push(positions);
    }
    return rings.length > 0 ? { type: 'Polygon', coordinates: rings } : undefined;
  }

  const polygons: Position[][][] = [];
  for (const polygon of geometry.coordinates) {
    if (!Array.isArray(polygon)) return undefined;

    const rings: Position[][] = [];
    for (const ring of polygon) {
      const positions = toRing(ring);
      if (!positions) return undefined;
      rings.push(positions);
    }
    if (rings.length === 0) return undefined;
    polygons.push(rings);
  }

  return polygons.length > 0
    ? { type: 'MultiPolygon', coordinates: polygons }
    : undefined;
}

export function SvgPolygon({
  polygon,
  className,
  fill = 'rgba(34, 197, 94, 0.4)',
  stroke = '#16a34a',
  strokeWidth = 1,
  ...opt
}: SvgPolygonProps): React.JSX.Element {
  const normalizedPolygon =
    polygon.type === 'MultiPolygon' ? multiPolygonToPolygon(polygon) : polygon;
  const positions = normalizedPolygon.coordinates.flat();

  if (!positions.length) {
    return <svg />;
  }

  const longitudes = positions.map(([lng]) => lng);
  const latitudes = positions.map(([, lat]) => lat);

  const minX = Math.min(...longitudes);
  const maxX = Math.max(...longitudes);
  const minY = Math.min(...latitudes);
  const maxY = Math.max(...latitudes);

  // Avoid zero-sized viewBox dimensions.
  const viewWidth = Math.max(maxX - minX, 0.000001);
  const viewHeight = Math.max(maxY - minY, 0.000001);

  const paths = normalizedPolygon.coordinates.map(
    (ring) =>
      ring
        .map(([lng, lat], index) => {
          const x = lng - minX;
          const y = maxY - lat;

          return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
        })
        .join(' ') + ' Z',
  );

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${viewWidth} ${viewHeight}`}
      width={opt.width ?? '100%'}
      height={opt.height ?? '100%'}
      preserveAspectRatio="xMidYMid meet"
      style={{ display: 'block', overflow: 'visible' }}
    >
      <path
        d={paths.join(' ')}
        fill={fill}
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        fillRule="evenodd"
        className={className}
      />
    </svg>
  );
}
