import { useId, type CSSProperties, type ReactNode } from 'react';

/* -------------------------------------------------------------------------- */
/*  Geometry                                                                  */
/* -------------------------------------------------------------------------- */

const VIEW_W = 674.46362;
const VIEW_H = 885.36279;

/** The decorative scene is drawn in a space shifted left by this offset. */
const SCENE_OFFSET = 'translate(-1106.5364 0.95526904)';

const BG_PATH =
  'm 1354.9303,885 c -37.7175,-74.97373 -156.4773,-72.61382 -179.8758,-148.07254 -17.0531,-54.9952 64.4445,-132.39902 97.9903,-244.52217 33.5459,-112.12315 -27.2247,-205.62085 -4.5366,-270.83437 22.6882,-65.21351 96.141,-68.17706 129.2928,-105.70253 C 1430.9528,76.342922 1446.0259,22.290869 1467.2107,0 H 1781 V 885 Z';

const CURVE_PATH =
  'm 1165.413,881.8388 c 0,0 -57.3162,-35.80872 -57.7413,-103.61365 -0.4252,-67.80493 90.746,-132.25454 143.2448,-226.13637 52.4988,-93.88183 24.1278,-200.03891 16.1304,-278.08471 -7.9973,-78.0458 41.9763,-102.98519 81.2137,-126.12205 C 1387.498,124.74516 1394.1496,20.911123 1426.853,0';

const EDGE_PATH =
  'm 1355.6735,883.27367 c -37.7175,-74.9738 -156.4773,-71.7536 -179.8758,-147.2123 -17.0531,-54.9952 64.4445,-132.3991 97.9903,-244.5222 33.5459,-112.12316 -27.2247,-205.62086 -4.5366,-270.83438 22.6882,-65.21351 96.141,-68.17706 129.2928,-105.70253 33.1518,-37.52548 48.2249,-91.57753 69.4098,-113.8684';

/* -------------------------------------------------------------------------- */
/*  Theme                                                                     */
/* -------------------------------------------------------------------------- */

type Paint = readonly [color: string, opacity: number];
type Stop = readonly [offset: number, light: Paint, dark: Paint];

const WHITE = '#ffffff';
const MIST = '#8fa39a';

const BG_STOPS: Stop[] = [
  [0, ['#f4efea', 0.25], ['#1b1f1c', 0.55]],
  [0.3, ['#edece7', 0.8], ['#161a18', 0.92]],
  [0.6, [WHITE, 0.7], ['#111413', 0.9]],
  [0.9, ['#e7eae5', 0.25], ['#1a201b', 0.55]],
];

const EDGE_STOPS: Stop[] = [
  [0, [WHITE, 1], [MIST, 0.8]],
  [0.05, [WHITE, 0], [MIST, 0]],
  [0.15, [WHITE, 1], [MIST, 0.7]],
  [0.27, [WHITE, 0], [MIST, 0]],
  [0.4, ['#e8f883', 1], ['#cfe35a', 0.9]],
  [0.7, [WHITE, 1], [MIST, 0.6]],
  [0.5, ['#f9ffa359', 1], ['#dff06a59', 1]],
  [0.9, [WHITE, 0.3], [MIST, 0.2]],
  [1, [WHITE, 1], [MIST, 0.5]],
];

const CURVE_STOPS: Stop[] = [
  [0, [WHITE, 1], [MIST, 0.7]],
  [0.08, [WHITE, 0.3], [MIST, 0.2]],
  [0.16, ['#f0fcdd', 1], ['#8fae72', 0.8]],
  [0.21, ['#f3fbe2', 1], ['#9bb87a', 0.8]],
  [0.4, ['#eef9b3', 1], ['#c3d861', 0.9]],
  [0.6, ['#ecf89c', 1], ['#cbe053', 0.9]],
  [0.85, ['#eaf885', 0.17], ['#cfe35a', 0.12]],
];

/** Exposes both themes as CSS variables; the class names pick one. */
const themeVars = ([color, opacity]: Paint, [dark, darkOpacity]: Paint) =>
  ({
    '--c': color,
    '--o': opacity,
    '--dc': dark,
    '--do': darkOpacity,
  }) as CSSProperties;

const STOP_CLASS =
  '[stop-color:var(--c)] [stop-opacity:var(--o)] dark:[stop-color:var(--dc)] dark:[stop-opacity:var(--do)]';

const FLOOD_CLASS =
  '[flood-color:var(--c)] [flood-opacity:var(--o)] dark:[flood-color:var(--dc)] dark:[flood-opacity:var(--do)]';

const Stops = ({ stops }: { stops: Stop[] }) => (
  <>
    {stops.map(([offset, light, dark]) => (
      <stop
        key={offset}
        offset={offset}
        className={STOP_CLASS}
        style={themeVars(light, dark)}
      />
    ))}
  </>
);

/* -------------------------------------------------------------------------- */
/*  Glow filter shared by the edge and the curve                              */
/* -------------------------------------------------------------------------- */

type Halo = readonly [blur: number, slope: number];

type GlowFilterProps = {
  id: string;
  /** Widest first. */
  halos: Halo[];
  light: Paint;
  dark: Paint;
};

const GlowFilter = ({ id, halos, light, dark }: GlowFilterProps) => (
  <filter
    id={id}
    filterUnits="objectBoundingBox"
    primitiveUnits="userSpaceOnUse"
    x="-100%"
    y="-100%"
    width="300%"
    height="300%"
    colorInterpolationFilters="sRGB"
  >
    {halos.map(([blur, slope], i) => (
      <feGaussianBlur
        key={`blur-${i}`}
        in="SourceGraphic"
        stdDeviation={blur}
        result={`blur${i}`}
      />
    ))}
    {halos.map(([, slope], i) => (
      <feComponentTransfer
        key={`glow-${i}`}
        in={`blur${i}`}
        result={`glow${i}`}
      >
        <feFuncA type="linear" slope={slope} />
      </feComponentTransfer>
    ))}

    {/* Brightness follows the source alpha */}
    <feComponentTransfer in="SourceAlpha" result="brightnessMask">
      <feFuncA type="gamma" amplitude="1" exponent="2" offset="0" />
    </feComponentTransfer>
    <feFlood
      className={FLOOD_CLASS}
      style={themeVars(light, dark)}
      result="tint"
    />
    <feComposite
      in="tint"
      in2="brightnessMask"
      operator="in"
      result="highlight"
    />

    <feMerge>
      {halos.map((_, i) => (
        <feMergeNode key={i} in={`glow${i}`} />
      ))}
      <feMergeNode in="SourceGraphic" />
      <feMergeNode in="highlight" />
    </feMerge>
  </filter>
);

/* -------------------------------------------------------------------------- */
/*  Component                                                                 */
/* -------------------------------------------------------------------------- */

type LoginContainerProps = {
  children?: ReactNode;
  className?: string;
};

export const LoginContainer = ({
  children,
  className,
}: LoginContainerProps) => {
  const uid = useId().replace(/:/g, '');

  const id = (name: string) => `${uid}-${name}`;
  const ref = (name: string) => `url(#${id(name)})`;

  return (
    <svg
      className={['h-screen place-self-end', className]
        .filter(Boolean)
        .join(' ')}
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      preserveAspectRatio="xMidYMid meet"
      xmlns="http://www.w3.org/2000/svg"
      overflow="visible"
    >
      <defs>
        <linearGradient
          id={id('bg-gradient')}
          gradientUnits="userSpaceOnUse"
          x1={592.96466}
          y1={772.69397}
          x2={1112.3396}
          y2={76.02787}
          gradientTransform="translate(608,0) rotate(-2)"
        >
          <Stops stops={BG_STOPS} />
        </linearGradient>

        <linearGradient
          id={id('edge-gradient')}
          gradientUnits="userSpaceOnUse"
          x1={818.04901}
          y1={887.48737}
          x2={1046.5684}
          y2={-22.259783}
          gradientTransform="translate(538.91931,-1.2033185)"
        >
          <Stops stops={EDGE_STOPS} />
        </linearGradient>

        <linearGradient
          id={id('curve-gradient')}
          gradientUnits="userSpaceOnUse"
          x1={997.7774}
          y1={-0.47500876}
          x2={993.42615}
          y2={881.04303}
          gradientTransform="translate(62)"
        >
          <Stops stops={CURVE_STOPS} />
        </linearGradient>

        {/* Background inner glow */}
        <filter
          id={id('innerGlow')}
          x="-20%"
          y="-20%"
          width="140%"
          height="140%"
          colorInterpolationFilters="sRGB"
        >
          <feGaussianBlur in="SourceAlpha" stdDeviation="150" result="blur" />
          <feComposite
            in="blur"
            in2="SourceAlpha"
            operator="arithmetic"
            k2="-1"
            k3="1"
            result="inner"
          />
          <feFlood
            className={FLOOD_CLASS}
            style={themeVars([WHITE, 1], ['#90ad55', 1])}
            result="color"
          />
          <feComposite in="color" in2="inner" operator="in" result="glow" />
          <feMerge>
            <feMergeNode in="SourceGraphic" />
            <feMergeNode in="glow" />
          </feMerge>
        </filter>

        <GlowFilter
          id={id('edgeGlow')}
          halos={[
            [10, 1.5],
            [6, 1.35],
            [4, 1.2],
            [2, 1.1],
            [1, 1],
          ]}
          light={[WHITE, 0.5]}
          dark={['#f1ffb0', 1]}
        />

        <GlowFilter
          id={id('curveGlow')}
          halos={[
            [8, 1.5],
            [5, 1.1],
            [3, 0.9],
            [1, 0.7],
          ]}
          light={[WHITE, 1]}
          dark={[WHITE, 1]}
        />

        <path
          id={id('bg')}
          d={BG_PATH}
          fill={ref('bg-gradient')}
          filter={ref('innerGlow')}
          stroke="none"
        />

        <path
          id={id('curve')}
          d={CURVE_PATH}
          fill="none"
          stroke={ref('curve-gradient')}
          strokeWidth={2}
          vectorEffect="non-scaling-stroke"
        />

        <path
          id={id('edge')}
          d={EDGE_PATH}
          fill="none"
          stroke={ref('edge-gradient')}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </defs>

      {/* Frosted backdrop */}
      <foreignObject
        x={0}
        y={0}
        width={VIEW_W}
        height={VIEW_H}
        aria-hidden="true"
      >
        <div
          className="h-full w-full"
          style={{
            backdropFilter: 'blur(4px)',
            pointerEvents: 'none',
            WebkitMaskImage: 'url(/login-backdrop-mask.svg)',
            maskImage: 'url(/login-backdrop-mask.svg)',
            WebkitMaskSize: '100% 100%',
            maskSize: '100% 100%',
            WebkitMaskRepeat: 'no-repeat',
            maskRepeat: 'no-repeat',
          }}
        />
      </foreignObject>

      {/* Decorative shapes */}
      <g transform={SCENE_OFFSET} aria-hidden="true">
        <use href={`#${id('bg')}`} />
        <use href={`#${id('edge')}`} filter={ref('edgeGlow')} />
        <use href={`#${id('curve')}`} filter={ref('curveGlow')} />
      </g>

      {/* Content */}
      <foreignObject x={200} y={150} width={450} height={VIEW_H - 150}>
        {children}
      </foreignObject>
    </svg>
  );
};
