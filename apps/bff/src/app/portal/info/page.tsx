'use client'

import PortalInfoDetails from '@/app/_components/portal/PortalInfoDetails';
import PortalNavigation from '@/app/_components/portal/PortalNavigation';
import { api } from '@/app/_lib/api.client';
import { useQuery } from '@tanstack/react-query';

export default function Page() {
    const { data: user} = useQuery(api.get('/auth/me').queryOptions);
    const { data: owner, isLoading: ownerLoading, isError: ownerError} = useQuery(api.get('/owners/{id}', {path: {id: user?.ownerId ?? ''}}).queryOptions);

    const {
      data: parcels,
      isLoading: isParcelsLoading,
      isError: isParcelsError,
    } = useQuery(api.get('/parcels').queryOptions);

  return (
    <div className="p-3 w-full h-full">
      <div className="p-5 bg-background w-full h-auto xl:h-full rounded-xl">
        <PortalNavigation />
        {ownerLoading || isParcelsLoading ? "در حال بارگذاری..."
        : ownerError || isParcelsError ? "بارگذاری با خطا مواجه شد!"
        : owner && parcels ? <PortalInfoDetails owner={owner} parcels={parcels.items}/>
        : "بارگذاری با خطا مواجه شد!"
        }
      </div>
    </div>
  );
}
