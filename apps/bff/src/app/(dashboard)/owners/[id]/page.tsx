import { getServerApi } from '@/app/_lib/api.server';
import {
  dehydrate,
  HydrationBoundary,
  QueryClient,
} from '@tanstack/react-query';
import { DeleteOwnerBox } from '@/app/_components/dashboard/owners/DeleteOwnerBox';
import { OwnerDetails } from '@/app/_components/dashboard/owners/OwnerDetails';

export const instant = false;

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const queryClient = new QueryClient();
  
  const [owner] = await Promise.all([
    queryClient.query(
      getServerApi().get('/owners/{id}', { path: { id } }).queryOptions,
    ),
    queryClient.query(
      getServerApi().get('/owners/{id}/parcels', { path: { id } })
        .queryOptions,
    ),
  ] as const);

  return (
    <div className="flex flex-col gap-4 p-4">
      <HydrationBoundary state={dehydrate(queryClient)}>
        <OwnerDetails id={id} />
        <DeleteOwnerBox owner={owner} />
      </HydrationBoundary>
    </div>
  );
}
