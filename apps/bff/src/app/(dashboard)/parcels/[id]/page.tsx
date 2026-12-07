import { DeleteParcelBox } from '@/app/_components/dashboard/parcels/DeleteParcelBox';
import { ParcleDetails } from '@/app/_components/dashboard/parcels/ParcelDetails';
import { getServerApi } from '@/app/_lib/api.server';
import {
  dehydrate,
  HydrationBoundary,
  QueryClient,
} from '@tanstack/react-query';

export const instant = false;

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const queryClient = new QueryClient();

  const [parcle] = await Promise.all([
    queryClient.query(
      getServerApi().get('/parcels/{id}/detail', { path: { id } }).queryOptions,
    ),
    queryClient.query(
      getServerApi().get('/parcels/{id}/owners', { path: { id } }).queryOptions,
    ),
  ] as const);

  return (
    <div className="flex flex-col gap-4 p-4">
      <HydrationBoundary state={dehydrate(queryClient)}>
        <ParcleDetails id={id} />
        <DeleteParcelBox parcel={parcle} />
      </HydrationBoundary>
    </div>
  );
}
