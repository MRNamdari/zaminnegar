'use client';

import { useRouter } from 'next/navigation';
import { Plus } from 'lucide-react';
import RegionsTable from '@/app/_components/dashboard/regions/RegionsTable';

export default function Page() {
  const router = useRouter();

  return (
    <div className="p-4 space-y-4 pb-20">
      <RegionsTable />

      <button
        type="button"
        title="افزودن منطقه"
        onClick={() => router.push('/map?create=region')}
        className="cursor-pointer p-4 rounded-full bg-action-primary fixed left-4 bottom-15 shadow-lg shadow-action-primary-hover/20"
      >
        <Plus className="text-black-fixed" />
      </button>
    </div>
  );
}
