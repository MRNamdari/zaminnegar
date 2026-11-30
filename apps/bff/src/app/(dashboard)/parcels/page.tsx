'use client';

import { useRouter } from 'next/navigation';
import { Plus } from 'lucide-react';
import ParcelsTable from '@/app/_components/dashboard/parcels/ParcelsTable';

export default function Page() {
  const router = useRouter();

  return (
    <div className="p-4 space-y-4 pb-20">
      <ParcelsTable />

      <button
        type="button"
        title="افزودن قطعه"
        onClick={() => router.push('/map?create=parcel')}
        className="cursor-pointer p-4 rounded-full bg-action-primary fixed left-4 bottom-15 shadow-lg shadow-action-primary-hover/20"
      >
        <Plus className="text-black-fixed" />
      </button>
    </div>
  );
}
