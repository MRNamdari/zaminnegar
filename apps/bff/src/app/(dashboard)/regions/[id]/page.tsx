import { getServerApi } from '@/app/_lib/api.server';
import { DeleteRegionBox } from '@/app/_components/dashboard/regions/DeleteRegionBox';
import { RegionDetails } from '@/app/_components/dashboard/regions/RegionDetails';

export const instant = false;

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const client = getServerApi().client;
  const [data, blocks, parcels] = await Promise.all([
    client.get('/regions/{id}/detail', { path: { id } }),
    client.get('/regions/{id}/blocks', { path: { id } }),
    client.get('/regions/{id}/parcels', { path: { id } }),
  ]);

  return (
    <div className="flex flex-col gap-4 p-4">
      <RegionDetails data={data} parcels={parcels} blocks={blocks}/>
      <DeleteRegionBox region={data} />
    </div>
  );
}
