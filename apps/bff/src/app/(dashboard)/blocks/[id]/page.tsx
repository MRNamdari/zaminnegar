import { getServerApi } from '@/app/_lib/api.server';
import { DeleteRegionBox } from '@/app/_components/dashboard/regions/DeleteRegionBox';
import { RegionDetails } from '@/app/_components/dashboard/regions/RegionDetails';
import {
  dehydrate,
  HydrationBoundary,
  QueryClient,
} from '@tanstack/react-query';
import { DeleteBlockBox } from '@/app/_components/dashboard/blocks/DeleteBlockBox';
import { BlockDetails } from '@/app/_components/dashboard/blocks/BlockDetails';

export const instant = false;

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const queryClient = new QueryClient();
  
  const [blocks] = await Promise.all([
    queryClient.query(
      getServerApi().get('/blocks/{id}/detail', { path: { id } }).queryOptions,
    ),
    queryClient.query(
      getServerApi().get('/blocks/{id}/parcels', { path: { id } })
        .queryOptions,
    ),
  ] as const);

  return (
    <div className="flex flex-col gap-4 p-4">
      <HydrationBoundary state={dehydrate(queryClient)}>
        <BlockDetails id={id} />
        <DeleteBlockBox block={blocks} />
      </HydrationBoundary>
    </div>
  );
}
