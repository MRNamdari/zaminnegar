
import { Plus } from 'lucide-react';
import ParcelsTable from '@/app/_components/dashboard/parcels/ParcelsTable';
import Link from 'next/link'
import { requireAuth } from '@/app/_lib/auth/auth';
import { requirePermission } from '@/app/features/auth/require-permission';
import { dashboardTableSearchParamsCache } from '@/app/_lib/dashboard-table-search-params';
import { Action, Resource } from '@zaminnegar/api/permissions';
import { Metadata } from 'next';

export const metadata:Metadata  = {
  title: 'قطعات'
}

export default async function Page({
  searchParams,
}: PageProps<'/dashboard/parcels'>) {
  const tableParams =
    await dashboardTableSearchParamsCache.parse(searchParams);

  const currentUser = await requireAuth();
  const permissions = {
    create: await requirePermission(currentUser, Resource.parcel, Action.create),
    update: await requirePermission(currentUser, Resource.parcel, Action.update),
    delete: await requirePermission(currentUser, Resource.parcel, Action.delete),
  }

  return (
    <div className="p-4 space-y-4 pb-20">
      <ParcelsTable {...tableParams} permission={permissions} />

      {permissions.create && (
        <Link
          title="افزودن قطعه"
          href={'/dashboard/map?create=parcel'}
          className="neu neu-interactive neu-light-top neu-depth-sm not-dark:neu-shadow-dark-lime-200 dark:neu-shadow-light-lime-600 p-4 rounded-full neu-surface-action-primary fixed left-4 bottom-15"
        >
          <Plus className="text-black-fixed" />
        </Link>
      )}
    </div>
  );
}
