import { api } from '@/app/_lib/api.client';
import { toPersianNumber } from '@/app/util';
import { useQuery } from '@tanstack/react-query';
import OutLookItems from './OutLookItems';


export function ParcelOutlook({ id }: { id: string }) {
  const { data } = useQuery(
    api.get('/parcels/{id}/owners', { path: { id } }).queryOptions,
  );
  return (
    <div className="mt-5 flex min-h-0 flex-1 flex-col gap-5 border-bs border-surface-raised pt-5">
      <div className="flex items-center justify-between">
        <span className="text-lg font-semibold">{'مالکین این قطعه'}</span>
        <span className="font-semibold">{toPersianNumber(data?.length ?? 0)}</span>
      </div>
      <OutLookItems data={data} level="parcel" />
    </div>
  );
}

export function BlockOutlook({ id }: { id: string }) {
  const { data } = useQuery(
    api.get('/blocks/{id}/parcels', { path: { id } }).queryOptions,
  );

  return (
    <div className="mt-5 flex min-h-0 flex-1 flex-col gap-5 border-bs border-surface-raised pt-5">
      <div className="flex items-center justify-between">
        <span className="text-lg font-semibold">{'قطعات این بلوک'}</span>
        <span className="font-semibold">{toPersianNumber(data?.length ?? 0)}</span>
      </div>
      <OutLookItems data={data} level="block" />
    </div>
  );
}

export function RegionOutlook({ id }: { id: string }) {
  const { data } = useQuery(
    api.get('/regions/{id}/blocks', { path: { id } }).queryOptions,
  );

  return (
    <div className="mt-5 flex min-h-0 flex-1 flex-col gap-5 border-bs border-surface-raised pt-5">
      <div className="flex items-center justify-between">
        <span className="text-lg font-semibold">{'بلوک های این منطقه'}</span>
        <span className="font-semibold">{toPersianNumber(data?.length ?? 0)}</span>
      </div>
      <OutLookItems data={data} level="region" />
    </div>
  );
}
