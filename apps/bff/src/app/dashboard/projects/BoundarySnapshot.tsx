
'use client';

import {
  useEffect,
  useRef,
  useState,
} from 'react';

interface BoundarySnapshotProps {
  boundaryId: string;
  zoom?: number;
  color?: string;
  className?: string;
}

export function BoundarySnapshot({
  boundaryId,
  zoom = 18,
  color = '#bcff40',
  className,
}: BoundarySnapshotProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const [svg, setSvg] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchSnapshot() {
      setLoading(true);
      setError(null);
      setSvg('');

      try {
        const response = await fetch(
          `/api/boundaries/${boundaryId}/tiles/snapshot?zoom=${zoom}`,
          {
            method: 'GET',
            credentials: 'same-origin',
            signal: controller.signal,
          },
        );

        if (!response.ok) {
          throw new Error(
            `Failed to load snapshot (${response.status})`,
          );
        }

        const contentType = response.headers.get('content-type');

        if (!contentType?.includes('image/svg+xml')) {
          throw new Error('Invalid snapshot response format');
        }

        const svgContent = await response.text();

        if (!svgContent.includes('<svg')) {
          throw new Error('Invalid SVG document');
        }

        setSvg(svgContent);
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : 'Failed to load boundary snapshot',
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchSnapshot();

    return () => controller.abort();
  }, [boundaryId, zoom]);

  return (
    <div
      ref={containerRef}
      className={className}
      style={{ color }}
      aria-busy={loading}
    >
      {error && (
        <div className="flex aspect-video items-center justify-center">
          <p className="text-sm text-destructive">
            {error}
          </p>
        </div>
      )}
      {!loading && !error && svg && (
        <div
          className="boundary-snapshot"
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      )}
    </div>
  );
}
