import { getServerApi } from '@/app/_lib/api.server';
import { QueryClient } from '@tanstack/react-query';
import { SVGProps } from 'react';

interface BoundarySnapshotProps extends SVGProps<SVGSVGElement> {
  id: string;
}

export async function BoundarySnapshot({
  id,
  ...attr
}: BoundarySnapshotProps) {
  const queryClient = new QueryClient();
  const data = await queryClient.query({
    ...getServerApi().get('/boundaries/{id}/tiles/snapshot', {
      path: { id: id },
    }).queryOptions,
  });

  return (
    <svg
      {...attr}
      xmlns="http://www.w3.org/2000/svg"
      xmlnsXlink="http://www.w3.org/1999/xlink"
      width={data.width}
      height={data.height}
      viewBox={`0 0 ${data.width} ${data.height}`}
    >
      <image
        x={0}
        y={0}
        width={data.width}
        height={data.height}
        href={`data:image/webp;base64,${data.image}`}
      />
      <path
        d={data.d}
        fill="currentColor"
        fillOpacity="0.18"
        fillRule="evenodd"
        stroke="currentColor"
        vectorEffect="non-scaling-stroke"
        strokeWidth="2.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}
