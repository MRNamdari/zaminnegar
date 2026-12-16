import { Query, QueryClient } from '@tanstack/react-query';
import PortalNavigation from '../../_components/portal/PortalNavigation';
import PortalParcelList, {
  PortalParcelItem,
} from '../../_components/portal/PortalParcelList';
import { getServerApi } from '@/app/_lib/api.server';
import { use } from 'react';
import { BoundarySnapshot } from '@/app/_components/dashboard/BoundarySnapshot';

export default function Page() {
  const api = getServerApi();
  const queryClient = new QueryClient();

  const user = use(queryClient.query(api.get('/auth/me').queryOptions));
  const parcels = use(
    queryClient.query(
      api.get('/owners/{id}/parcels', { path: { id: user?.ownerId ?? '' } })
        .queryOptions,
    ),
  );

  return (
    <div className="p-3 w-full h-full">
      <div className="p-5 w-full h-auto xl:h-full rounded-xl">
        <PortalParcelList>
          {parcels.map((p,i) => (
            <PortalParcelItem key={i} ownership={p}>
              <BoundarySnapshot
              id={p.parcel.boundaryId}
              color={
                p.parcel.status === 'active' ? 'var(--map-green)'
                : 'var(--map-orange)'
              }
              className='aspect-square w-full h-fit'></BoundarySnapshot>
            </PortalParcelItem>
          ))}
        </PortalParcelList>
      </div>
    </div>
  );
}
