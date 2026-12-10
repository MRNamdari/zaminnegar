'use client'

import PortalInfoDetails from '@/app/_components/portal/PortalInfoDetails';
import PortalNavigation from '@/app/_components/portal/PortalNavigation';
import { api } from '@/app/_lib/api.client';
import { useQuery } from '@tanstack/react-query';

export default function Page() {
    const { data, isLoading, isError} = useQuery(api.get('/auth/me').queryOptions);
    console.log(data);


  return (
    <div className="p-3 w-full h-full">
      <div className="p-5 bg-background w-full h-full rounded-xl">
        <PortalNavigation />
        {isLoading ? "در حال بارگذاری..."
        : isError ? "بارگذاری با خطا مواجه شد!"
        : <PortalInfoDetails data={data} />
        }
      </div>
    </div>
  );
}
