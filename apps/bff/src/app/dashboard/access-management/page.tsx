
import AccessManagementTable from '@/app/_components/dashboard/access-management/AccessManagementTable';
import { requireAuth } from '@/app/_lib/auth/auth';
import { requirePermission } from '@/app/features/auth/require-permission';
import { Action, Resource } from '@zaminnegar/api/permissions';
import { Metadata } from 'next';

export const metadata:Metadata  = {
  title: 'نقش‌ها'
}

export default async function Page() {

  const currentUser = await requireAuth();
  const permissions = {
    create: await requirePermission(currentUser, Resource.role, Action.create),
    update: await requirePermission(currentUser, Resource.role, Action.update),
    delete: await requirePermission(currentUser, Resource.role, Action.delete),
    read: await requirePermission(currentUser, Resource.role, Action.read),
  }

  return (
    <div className="space-y-4 p-4 pb-20">
      <AccessManagementTable permission={permissions} />
    </div>
  );
}
