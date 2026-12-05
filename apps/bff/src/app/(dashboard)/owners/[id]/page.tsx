import { getServerApi } from '@/app/_lib/api.server';
import FeatureDetailsBox from '@/app/_components/dashboard/feature-details/FeatureDetailsBox';
import DeleteFeatureBox from '@/app/_components/dashboard/feature-details/DeleteFeatureBox';

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const client = getServerApi().client;
  const [data, parcels] = await Promise.all([
    client.get('/owners/{id}', { path: { id } }),
    client.get('/owners/{id}/parcels', { path: { id } }),
  ]);
  const project = await client.get('/projects/{id}', {
    path: { id: data.projectId },
  });

  return (
    <div className="flex flex-col gap-4 p-4">
      <FeatureDetailsBox
        key={data.id}
        data={data}
        level="owner"
        projectName={project.name}
        parcels={parcels}
      />
      <DeleteFeatureBox
        id={data.id}
        name={data.name}
        level="owner"
        description={data.notes || 'برای این مالک توضیحی ثبت نشده است.'}
      />
    </div>
  );
}
