import { Plus } from 'lucide-react';
import BlocksTable from '@/app/_components/dashboard/blocks/BlocksTable';
import Link from 'next/link';
import { requireAuth } from '@/app/_lib/auth/auth';
import { requirePermission } from '@/app/features/auth/require-permission';
import { dashboardTableSearchParamsCache } from '@/app/_lib/dashboard-table-search-params';
import { Action, Resource } from '@zaminnegar/api/permissions';
import { Metadata } from 'next';

export const metadata:Metadata  = {
  title: 'بلوک‌ها'
}

export default async function Page({
  searchParams,
}: PageProps<'/dashboard/blocks'>) {
  const tableParams =
    await dashboardTableSearchParamsCache.parse(searchParams);

  const currentUser = await requireAuth();
  const permissions = {
    create: await requirePermission(currentUser, Resource.block, Action.create),
    update: await requirePermission(currentUser, Resource.block, Action.update),
    delete: await requirePermission(currentUser, Resource.block, Action.delete),
  };

  return (
    <div className="p-4 space-y-4 pb-20">
      <BlocksTable {...tableParams} permission={permissions} />

      {permissions.create && (
        <Link
          title="افزودن بلوک"
          href={'/dashboard/map?create=block'}
          className="cursor-pointer p-4 rounded-full bg-action-primary fixed left-4 bottom-15 shadow-lg shadow-action-primary-hover/20"
        >
          <Plus className="text-black-fixed" />
        </Link>
      )}
    </div>
  );
}
