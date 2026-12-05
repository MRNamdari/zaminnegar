import { getServerApi } from '@/app/_lib/api.server';
import DeleteFeatureBox from '@/app/_components/dashboard/feature-details/DeleteFeatureBox';
import FeatureDetailsBox from '@/app/_components/dashboard/feature-details/FeatureDetailsBox';

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await getServerApi().client.get('/blocks/{id}/detail', {
    path: { id },
  });

  return (
    <div className="flex flex-col gap-4 p-4">
      <FeatureDetailsBox key={data.id} data={data} level="block" />
      <DeleteFeatureBox
        id={data.id}
        name={data.name}
        level="block"
        hasParcels={data.parcels.length > 0}
        description={
          data.description ||
          'پیش از حذف، قطعات وابسته و اطلاعات این بلوک را بررسی کنید.'
        }
      />
    </div>
  );
}
