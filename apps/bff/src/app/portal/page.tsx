'use client'

import { useQuery } from "@tanstack/react-query";
import PortalNavigation from "../_components/portal/PortalNavigation";
import PortalParcelList from "../_components/portal/PortalParcelList";
import { api } from "../_lib/api.client";

export default function Page() {
  const { data } = useQuery(api.get('/parcels').queryOptions)


  return(
    <div className="p-3 w-full h-full">
        <div className="p-5 bg-background w-full h-full rounded-xl">
            <PortalNavigation/>
            <PortalParcelList parcels={[]}/>
        </div>
    </div>
  )
}
