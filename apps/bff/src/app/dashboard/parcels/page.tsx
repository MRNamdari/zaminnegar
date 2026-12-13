
import { Plus } from 'lucide-react';
import ParcelsTable from '@/app/_components/dashboard/parcels/ParcelsTable';
import Link from 'next/link'
import { requireAuth } from '@/app/_lib/auth/auth';
import { requirePermission } from '@/app/features/auth/require-permission';
import { Action, Resource } from '@zaminnegar/api/permissions';
import { Metadata } from 'next';

export const metadata:Metadata  = {
  title: 'قطعات'
}

export default async function Page() {

  const currentUser = await requireAuth();
  const permissions = {
    create: await requirePermission(currentUser, Resource.parcel, Action.create),
    update: await requirePermission(currentUser, Resource.parcel, Action.update),
    delete: await requirePermission(currentUser, Resource.parcel, Action.delete),
  }

  return (
    <div className="p-4 space-y-4 pb-20">
      <ParcelsTable permission={permissions} />

      {permissions.create &&
      <Link
        title="افزودن قطعه"
        href={'/dashboard/map?create=parcel'}
        className="cursor-pointer p-4 rounded-full bg-action-primary fixed left-4 bottom-15 shadow-lg shadow-action-primary-hover/20"
      >
        <Plus className="text-black-fixed" />
      </Link>
      }
    </div>
  );
}
