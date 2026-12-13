
import { Plus } from 'lucide-react';
import RegionsTable from '@/app/_components/dashboard/regions/RegionsTable';
import Link from 'next/link';
import { requireAuth } from '@/app/_lib/auth/auth';
import { requirePermission } from '@/app/features/auth/require-permission';
import { dashboardTableSearchParamsCache } from '@/app/_lib/dashboard-table-search-params';
import { Action, Resource } from '@zaminnegar/api/permissions';
import { Metadata } from 'next';

export const metadata:Metadata  = {
  title: 'مناطق'
}

export default async function Page({
  searchParams,
}: PageProps<'/dashboard/regions'>) {
  const tableParams =
    await dashboardTableSearchParamsCache.parse(searchParams);

  const currentUser = await requireAuth();
  const permissions = {
    create: await requirePermission(currentUser, Resource.region, Action.create),
    update: await requirePermission(currentUser, Resource.region, Action.update),
    delete: await requirePermission(currentUser, Resource.region, Action.delete),
  }

  return (
    <div className="p-4 space-y-4 pb-20">
      <RegionsTable {...tableParams} permission={permissions} />

      {permissions.create &&
      <Link
        title="افزودن منطقه"
        href={'/dashboard/map?create=region'}
        className="cursor-pointer p-4 rounded-full bg-action-primary fixed left-4 bottom-15 shadow-lg shadow-action-primary-hover/20"
      >
        <Plus className="text-black-fixed" />
      </Link>
      }
    </div>
  );
}
