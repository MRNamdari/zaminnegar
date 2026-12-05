
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import type { CSSProperties, PointerEvent, ReactNode } from "react";
// import "./ResizableSplit.css";

type Panel = "first" | "second";
type Direction = "horizontal" | "vertical";
type CSSSize = number | string;

type Collapsible = Panel | "both" | "none";

interface ResizableSplitProps {
  first: ReactNode;
  second: ReactNode;

  direction?: Direction;
  collapsible?: Collapsible;

  size?: {
    panel?: Panel;
    initial?: CSSSize;
    min?: CSSSize;
    max?: CSSSize;
  };

  otherMinSize?: CSSSize;
  collapseAt?: CSSSize;
  handleSize?: CSSSize;

  className?: string;
  firstClassName?: string;
  secondClassName?: string;
  handleClassName?: string;
  handleContent?: ReactNode;
}

interface Metrics {
  container: number;
  available: number;
  handle: number;
  min: number;
  max: number;
  otherMin: number;
  collapseAt: number;
}

interface DragState {
  pointerId: number;
  startPosition: number;
  startFirstSize: number;
}

const DEFAULT_HANDLE_SIZE = 8;
const DEFAULT_PANEL_SIZE = 320;
const DEFAULT_MIN_SIZE = 120;
const DEFAULT_COLLAPSE_AT = 48;

function resolveSize(
  value: CSSSize,
  container: HTMLElement,
  direction: Direction,
): number {
  if (typeof value === "number") {
    return value;
  }

  const probe = document.createElement("div");

  Object.assign(probe.style, {
    position: "absolute",
    visibility: "hidden",
    pointerEvents: "none",
    boxSizing: "border-box",
  });

  if (direction === "horizontal") {
    probe.style.width = value;
    probe.style.height = "0";
  } else {
    probe.style.height = value;
    probe.style.width = "0";
  }

  container.appendChild(probe);

  const rect = probe.getBoundingClientRect();
  probe.remove();

  return direction === "horizontal" ? rect.width : rect.height;
}

function toCssSize(value: CSSSize): string {
  return typeof value === "number" ? `${value}px` : value;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function getFirstSizeBounds(
  metrics: Metrics,
  panel: Panel,
) {
  const { available, min, max, otherMin } = metrics;

  const safeOtherMin = Math.min(otherMin, available);

  if (panel === "first") {
    const lower = Math.min(min, available - safeOtherMin);
    const upper = Math.min(max, available - safeOtherMin);

    return {
      min: lower,
      max: Math.max(lower, upper),
    };
  }

  const lower = Math.max(
    safeOtherMin,
    available - max,
  );

  const upper = Math.min(
    available - min,
    available - safeOtherMin,
  );

  return {
    min: Math.min(lower, upper),
    max: Math.max(lower, upper),
  };
}

function getInitialFirstSize(
  metrics: Metrics,
  panel: Panel,
  initial: number,
) {
  const bounds = getFirstSizeBounds(metrics, panel);

  const targetSize = clamp(initial, 0, metrics.available);

  const firstSize =
    panel === "first"
      ? targetSize
      : metrics.available - targetSize;

  return clamp(firstSize, bounds.min, bounds.max);
}

export function ResizableSplit({
  first,
  second,
  direction = "horizontal",
  collapsible = "first",
  size,
  otherMinSize = DEFAULT_MIN_SIZE,
  collapseAt = DEFAULT_COLLAPSE_AT,
  handleSize = DEFAULT_HANDLE_SIZE,
  className = "",
  firstClassName = "",
  secondClassName = "",
  handleClassName = "",
  handleContent,
}: ResizableSplitProps) {
  const panel = size?.panel ?? "first";

  const rootRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const lastExpandedSizeRef = useRef<number | null>(null);
  const didDragRef = useRef(false);

  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [firstSize, setFirstSize] = useState<number | null>(null);
  const [collapsedPanel, setCollapsedPanel] = useState<Panel | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const canCollapse = useCallback(
    (target: Panel) =>
      collapsible === "both" || collapsible === target,
    [collapsible],
  );

  // Measure the container and resolve CSS sizes into pixels.
  useEffect(() => {
    const container = rootRef.current;

    if (!container) return;

    const measure = () => {
      const rect = container.getBoundingClientRect();

      const containerSize =
        direction === "horizontal" ? rect.width : rect.height;

      const resolvedHandleSize = resolveSize(
        handleSize,
        container,
        direction,
      );

      const available = Math.max(
        0,
        containerSize - resolvedHandleSize,
      );

      const resolvedMin = resolveSize(
        size?.min ?? DEFAULT_MIN_SIZE,
        container,
        direction,
      );

      const resolvedMax = size?.max
        ? resolveSize(size.max, container, direction)
        : available;

      const resolvedOtherMin = resolveSize(
        otherMinSize,
        container,
        direction,
      );

      const resolvedCollapseAt = resolveSize(
        collapseAt,
        container,
        direction,
      );

      const nextMetrics: Metrics = {
        container: containerSize,
        available,
        handle: resolvedHandleSize,
        min: resolvedMin,
        max: Math.max(resolvedMin, resolvedMax),
        otherMin: resolvedOtherMin,
        collapseAt: resolvedCollapseAt,
      };

      setMetrics(nextMetrics);

      setFirstSize((current) => {
        if (collapsedPanel === "first") return 0;
        if (collapsedPanel === "second") return available;

        if (current === null) {
          const initial = resolveSize(
            size?.initial ?? DEFAULT_PANEL_SIZE,
            container,
            direction,
          );

          const next = getInitialFirstSize(
            nextMetrics,
            panel,
            initial,
          );

          lastExpandedSizeRef.current = next;
          return next;
        }

        const bounds = getFirstSizeBounds(nextMetrics, panel);
        const next = clamp(current, bounds.min, bounds.max);

        lastExpandedSizeRef.current = next;
        return next;
      });
    };

    measure();

    const observer = new ResizeObserver(measure);
    observer.observe(container);

    return () => observer.disconnect();
  }, [
    direction,
    handleSize,
    size?.initial,
    size?.min,
    size?.max,
    panel,
    otherMinSize,
    collapseAt,
    collapsedPanel,
  ]);

  const getPointerPosition = (event: PointerEvent<HTMLButtonElement>) =>
    direction === "horizontal" ? event.clientX : event.clientY;

  const resizeFromPointer = useCallback(
    (event: PointerEvent<HTMLButtonElement>) => {
      const drag = dragRef.current;

      if (!drag || !metrics || event.pointerId !== drag.pointerId) {
        return;
      }

      const delta = getPointerPosition(event) - drag.startPosition;

      if (Math.abs(delta) > 3) {
        didDragRef.current = true;
      }

      const proposedFirstSize = drag.startFirstSize + delta;
      const proposedSecondSize =
        metrics.available - proposedFirstSize;

      if (
        canCollapse("first") &&
        proposedFirstSize <= metrics.collapseAt
      ) {
        setCollapsedPanel("first");
        setFirstSize(0);
        return;
      }

      if (
        canCollapse("second") &&
        proposedSecondSize <= metrics.collapseAt
      ) {
        setCollapsedPanel("second");
        setFirstSize(metrics.available);
        return;
      }

      const bounds = getFirstSizeBounds(metrics, panel);

      const nextSize = clamp(
        proposedFirstSize,
        bounds.min,
        bounds.max,
      );

      setCollapsedPanel(null);
      setFirstSize(nextSize);
      lastExpandedSizeRef.current = nextSize;
    },
    [metrics, panel, canCollapse, direction],
  );

  const handlePointerDown = (
    event: PointerEvent<HTMLButtonElement>,
  ) => {
    if (event.button !== 0 || !metrics || firstSize === null) {
      return;
    }

    event.preventDefault();

    didDragRef.current = false;

    dragRef.current = {
      pointerId: event.pointerId,
      startPosition: getPointerPosition(event),
      startFirstSize:
        collapsedPanel === "first"
          ? 0
          : collapsedPanel === "second"
            ? metrics.available
            : firstSize,
    };

    event.currentTarget.setPointerCapture(event.pointerId);
    setIsDragging(true);
  };

  const handlePointerUp = (
    event: PointerEvent<HTMLButtonElement>,
  ) => {
    if (dragRef.current?.pointerId !== event.pointerId) return;

    dragRef.current = null;
    setIsDragging(false);
  };

  const toggleCollapse = () => {
    if (collapsible === "none" || !metrics || firstSize === null) {
      return;
    }

    // A drag also generates a click. Don't toggle after dragging.
    if (didDragRef.current) {
      didDragRef.current = false;
      return;
    }

    const target: Panel =
      collapsedPanel ??
      (collapsible === "second" ? "second" : "first");

    if (collapsedPanel) {
      const restoredSize = lastExpandedSizeRef.current;

      if (restoredSize !== null) {
        const bounds = getFirstSizeBounds(metrics, panel);
        setFirstSize(
          clamp(restoredSize, bounds.min, bounds.max),
        );
      }

      setCollapsedPanel(null);
      return;
    }

    lastExpandedSizeRef.current = firstSize;

    setCollapsedPanel(target);
    setFirstSize(
      target === "first" ? 0 : metrics.available,
    );
  };

  const handleKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
  ) => {
    if (!metrics || firstSize === null) return;

    const isNegative =
      direction === "horizontal"
        ? event.key === "ArrowLeft"
        : event.key === "ArrowUp";

    const isPositive =
      direction === "horizontal"
        ? event.key === "ArrowRight"
        : event.key === "ArrowDown";

    if (!isNegative && !isPositive) return;

    event.preventDefault();

    const delta = event.shiftKey ? 40 : 10;
    const next = firstSize + (isPositive ? delta : -delta);
    const bounds = getFirstSizeBounds(metrics, panel);

    const nextSecond = metrics.available - next;

    if (canCollapse("first") && next <= metrics.collapseAt) {
      setCollapsedPanel("first");
      setFirstSize(0);
      return;
    }

    if (canCollapse("second") && nextSecond <= metrics.collapseAt) {
      setCollapsedPanel("second");
      setFirstSize(metrics.available);
      return;
    }

    const clamped = clamp(next, bounds.min, bounds.max);

    setCollapsedPanel(null);
    setFirstSize(clamped);
    lastExpandedSizeRef.current = clamped;
  };

  const resolvedFirstSize =
    firstSize ?? (metrics ? metrics.available / 2 : 0);

  const initialSize = size?.initial ?? DEFAULT_PANEL_SIZE;
  const initialFirstBasis =
    panel === "first"
      ? toCssSize(initialSize)
      : `calc(100% - ${toCssSize(initialSize)} - ${toCssSize(handleSize)})`;

  const resolvedHandleSize = metrics?.handle ?? DEFAULT_HANDLE_SIZE;

  const panelTransition = isDragging
    ? "none"
    : "flex-basis 180ms ease";

  const firstStyle: CSSProperties = {
    flex:
      firstSize === null
        ? `0 0 ${initialFirstBasis}`
        : `0 0 ${resolvedFirstSize}px`,
    transition: panelTransition,
  };

  const secondStyle: CSSProperties = {
    flex: "1 1 0",
    transition: panelTransition,
  };

  const handleStyle: CSSProperties = {
    flex: `0 0 ${resolvedHandleSize}px`,
  };

  return (
    <div
      ref={rootRef}
      className={`split-root ${className}`}
      data-direction={direction}
      data-dragging={isDragging}
      style={{ position: "relative" }}
    >
      <div
        className={`split-panel split-panel--first ${firstClassName}`}
        style={firstStyle}
      >
        {first}
      </div>

      <button
        type="button"
        className={`split-handle ${handleClassName}`}
        style={handleStyle}
        onPointerDown={handlePointerDown}
        onPointerMove={resizeFromPointer}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onClick={toggleCollapse}
        onKeyDown={handleKeyDown}
        aria-label="Resize panels"
        aria-orientation={
          direction === "horizontal" ? "vertical" : "horizontal"
        }
        aria-valuenow={
          metrics
            ? Math.round(
                (resolvedFirstSize / metrics.available) * 100,
              )
            : undefined
        }
        role="separator"
      >
        {handleContent ?? (
          <span className="split-handle-grip" aria-hidden="true" />
        )}
      </button>

      <div
        className={`split-panel split-panel--second ${secondClassName}`}
        style={secondStyle}
      >
        {second}
      </div>
    </div>
  );
}
