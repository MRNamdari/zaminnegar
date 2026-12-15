import ParcelDetails from '@/app/_components/portal/parcel/ParcelDetails';
import {
  dehydrate,
  HydrationBoundary,
  QueryClient,
} from '@tanstack/react-query';

export const instant = false;

export default async function DetailsParcel({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const queryClient = new QueryClient();

  return (
    <div className="flex flex-col gap-4 p-4">
      <HydrationBoundary state={dehydrate(queryClient)}>
        <ParcelDetails id={id} />
      </HydrationBoundary>
    </div>
  );
}
