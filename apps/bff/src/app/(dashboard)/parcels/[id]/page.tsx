import { getServerApi } from '@/app/_lib/api.server';
import DeleteFeatureBox from '@/app/_components/dashboard/feature-details/DeleteFeatureBox';
import FeatureDetailsBox from '@/app/_components/dashboard/feature-details/FeatureDetailsBox';

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await getServerApi().client.get('/parcels/{id}/detail', {
    path: { id },
  });

  return (
    <div className="flex flex-col gap-4 p-4">
      <FeatureDetailsBox key={data.id} data={data} level="parcel" />
      <DeleteFeatureBox
        id={data.id}
        name={data.name}
        level="parcel"
        description="پیش از حذف، اطلاعات این قطعه و سهم مالکان آن را بررسی کنید."
      />
    </div>
  );
}