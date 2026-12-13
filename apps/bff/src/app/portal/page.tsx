'use client'

import { useQuery } from "@tanstack/react-query";
import PortalNavigation from "../_components/portal/PortalNavigation";
import PortalParcelList from "../_components/portal/PortalParcelList";
import { api } from "../_lib/api.client";

export default function Page() {
  const {
    data: user,
    isLoading: userLoading,
    isError: userError,
  } = useQuery(api.get('/auth/me').queryOptions);

  const {data: parcel, isLoading: parcelLoading, isError:parcelError} = useQuery(api.get('/owners/{id}/parcels' , {path: {id: user?.ownerId ?? ''}}).queryOptions);

  return(
    <div className="p-3 w-full h-full">
        <div className="p-5 bg-background w-full h-auto xl:h-full rounded-xl">
            <PortalNavigation/>
            {userLoading || parcelLoading ? "در حال بارگذاری..."
                    : userError || parcelError ? "بارگذاری با خطا مواجه شد!"
                    : user && parcel ? <PortalParcelList parcels={parcel}/>
                    : "بارگذاری با خطا مواجه شد!"
                  }
        </div>
    </div>
  )
}
