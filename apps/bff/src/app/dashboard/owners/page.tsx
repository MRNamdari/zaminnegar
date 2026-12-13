
import OwnersTable from '@/app/_components/dashboard/owners/OwnersTable';
import OwnerCreateDialog from '@/app/_components/dashboard/owners/OwnerCreateDialog';
import { requireAuth } from '@/app/_lib/auth/auth';
import { requirePermission } from '@/app/features/auth/require-permission';
import { dashboardTableSearchParamsCache } from '@/app/_lib/dashboard-table-search-params';
import { Action, Resource } from '@zaminnegar/api/permissions';
import { Metadata } from 'next';

export const metadata:Metadata  = {
  title: 'مالکین'
}

export default async function Page({
  searchParams,
}: PageProps<'/dashboard/owners'>) {
  const tableParams =
    await dashboardTableSearchParamsCache.parse(searchParams);

  const currentUser = await requireAuth();
  const permissions = {
    create: await requirePermission(currentUser, Resource.owner, Action.create),
    update: await requirePermission(currentUser, Resource.owner, Action.update),
    delete: await requirePermission(currentUser, Resource.owner, Action.delete),
  }

  return (
    <div className="p-4 space-y-4 pb-20">
      <OwnersTable {...tableParams} permission={permissions} />

      {permissions.create && (
      <OwnerCreateDialog/>
      )}
    </div>
  );
}
