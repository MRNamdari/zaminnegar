import PortalHeader from './portal/PortalHeader';
import { SessionRenewal } from './providers/SessionRenewal';
import { requireAuth } from '../_lib/auth/auth';
import PortalNavigation from './portal/PortalNavigation';

export default async function AuthenticatedPortal({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAuth();

  return (
    <>
      <SessionRenewal />
      <div className="grid grid-rows-[auto_1fr_auto] lg:grid-rows-[auto_1fr] grid-cols-1 lg:grid-cols-[1fr_auto] not-lg:gap-3 not-lg:px-2 not-lg:pb-2 h-screen">
        <div className="col-span-1 max-h-25 h-full">
          <PortalHeader />
        </div>
          <PortalNavigation />
        <main className="row-span-1 h-full overflow-y-auto bg-background mx-3 mt-3 rounded-xl">{children}</main>
      </div>
    </>
  );
}
