import { getServerApi } from '@/app/_lib/api.server';
import FeatureDetailsBox from '@/app/_components/dashboard/feature-details/FeatureDetailsBox';
import DeleteFeatureBox from '@/app/_components/dashboard/feature-details/DeleteFeatureBox';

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
      <FeatureDetailsBox
        key={data.id}
        data={data}
        level="region"
        blocks={blocks}
        parcels={parcels}
      />
      <DeleteFeatureBox
        id={data.id}
        name={data.name}
        level="region"
        hasBlocks={blocks.length > 0}
        hasParcels={parcels.length > 0}
        description={
          data.description ||
          'پیش از حذف، بلوک‌ها و قطعات وابسته به این منطقه را بررسی کنید.'
        }
      />
    </div>
  );
}
