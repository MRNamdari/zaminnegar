import { api } from '@/app/_lib/api.client';
import { toPersianNumber } from '@/app/util';
import { useQuery } from '@tanstack/react-query';
import OutLookItems from './OutLookItems';


export function ParcelOutlook({ id }: { id: string }) {
  const { data } = useQuery(
    api.get('/parcels/{id}/detail', { path: { id } }).queryOptions,
  );

  return (
    <div className="flex flex-col gap-5 border-bs border-surface-raised mt-5 pt-5">
      <div className="flex items-center justify-between">
        <span className="text-lg font-semibold">{'مالکین این قطعه'}</span>
        <span className="font-semibold">{toPersianNumber(data?.ownerships.length ?? 0)}</span>
      </div>
      <OutLookItems data={data} level="parcel" />
    </div>
  );
}

export function BlockOutlook({ id }: { id: string }) {
  const { data } = useQuery(
    api.get('/blocks/{id}/detail', { path: { id } }).queryOptions,
  );

  return (
    <div className="flex flex-col gap-5 border-bs border-surface-raised mt-5 pt-5">
      <div className="flex items-center justify-between">
        <span className="text-lg font-semibold">{'قطعات این بلوک'}</span>
        <span className="font-semibold">{toPersianNumber(data?.parcels.length ?? 0)}</span>
      </div>
      <OutLookItems data={data} level="block" />
    </div>
  );
}

export function RegionOutlook({ id }: { id: string }) {
  const { data } = useQuery(
    api.get('/regions/{id}/detail', { path: { id } }).queryOptions,
  );

  return (
    <div className="flex flex-col gap-5 border-bs border-surface-raised mt-5 pt-5">
      <div className="flex items-center justify-between">
        <span className="text-lg font-semibold">{'بلوک های این منطقه'}</span>
        <span className="font-semibold">{toPersianNumber(data?.blocks.length ?? 0)}</span>
      </div>
      <OutLookItems data={data} level="region" />
    </div>
  );
}
