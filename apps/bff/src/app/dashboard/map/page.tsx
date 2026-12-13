import { MapPageContent } from '@/app/_components/dashboard/map/MapPageContent';
import { MapWorkspace } from '@/app/_components/dashboard/map/MapWorkspace';
import { requireAuth } from '@/app/_lib/auth/auth';
import { AuthContextProvider } from '@/app/features/auth/auth-context';
import { requirePermission } from '@/app/features/auth/require-permission';
import { Action, Resource } from '@zaminnegar/api/permissions';

export default async function MapPage({ searchParams }: PageProps<'/dashboard/map'>) {
  const currentUser = await requireAuth();

  const permissions = {
    create: (
      [
        [
          'parcel',
          requirePermission(currentUser, Resource.parcel, Action.create),
        ],
        [
          'block',
          requirePermission(currentUser, Resource.block, Action.create),
        ],
        [
          'region',
          requirePermission(currentUser, Resource.region, Action.create),
        ],
      ] as const
    )
      .filter(([_, p]) => p)
      .map(([f]) => f),
    delete:
      requirePermission(currentUser, Resource.parcel, Action.delete) &&
      requirePermission(currentUser, Resource.block, Action.delete) &&
      requirePermission(currentUser, Resource.region, Action.delete),
    edit:
      requirePermission(currentUser, Resource.parcel, Action.update) &&
      requirePermission(currentUser, Resource.block, Action.update) &&
      requirePermission(currentUser, Resource.region, Action.update),
  } as const;

  return (
    <AuthContextProvider value={currentUser}>
    <MapWorkspace
    config={{
      permissions: {
        create: permissions.create,
        edit: permissions.edit,
        delete: permissions.delete,
      },
    }}
    >
      <MapPageContent />
    </MapWorkspace>
    </AuthContextProvider>
  );
}
