
import ProjectsTable from '@/app/_components/dashboard/projects/ProjectsTable';
import ProjectsCreateDialog from '@/app/_components/dashboard/projects/ProjectsCreateDialog';
import { requireAuth } from '@/app/_lib/auth/auth';
import { requirePermission } from '@/app/features/auth/require-permission';
import { Action, Resource } from '@zaminnegar/api/permissions';
import { Metadata } from 'next';

export const metadata:Metadata  = {
  title: 'پروژه‌ها'
}

export default async function Page() {

  const currentUser = await requireAuth();
  const permissions = {
    create: requirePermission(currentUser, Resource.project, Action.manage),
    update: requirePermission(currentUser, Resource.project, Action.update),
    delete: requirePermission(currentUser, Resource.project, Action.delete),
    memberRead: requirePermission(currentUser, Resource.member, Action.read),
  }

  // Render Page
  // Displays the projects table, floating action button, and create project dialog.
  return (
    <div className="p-4 space-y-4 pb-20">
      <ProjectsTable permission={permissions} />

      {permissions.create && (
      <ProjectsCreateDialog/>
      )}
    </div>
  );
}
