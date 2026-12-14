import ProjectsTable from '@/app/_components/dashboard/projects/ProjectsTable';
import ProjectsCreateDialog from '@/app/_components/dashboard/projects/ProjectsCreateDialog';
import { requireAuth } from '@/app/_lib/auth/auth';
import { dashboardTableSearchParamsCache } from '@/app/_lib/dashboard-table-search-params';
import { requirePermission } from '@/app/features/auth/require-permission';
import { Action, Resource } from '@zaminnegar/api/permissions';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'پروژه‌ها',
};

export const instant = false;

export default async function Page({
  searchParams,
}: PageProps<'/dashboard/projects'>) {
  const tableParams = await dashboardTableSearchParamsCache.parse(searchParams);

  const currentUser = await requireAuth();

  const permissions = {
    create: requirePermission(currentUser, Resource.project, Action.manage),
    update: requirePermission(currentUser, Resource.project, Action.update),
    delete: requirePermission(currentUser, Resource.project, Action.delete),
    memberRead: requirePermission(currentUser, Resource.member, Action.read),
  };

  return (
    <div className="space-y-4 p-4 pb-20">
      <ProjectsTable {...tableParams} permission={permissions} />

      {permissions.create && <ProjectsCreateDialog />}
    </div>
  );
}
