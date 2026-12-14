import PortalHeader from './portal/PortalHeader';
import { SessionRenewal } from './providers/SessionRenewal';
import { requireAuth } from '../_lib/auth/auth';

export default async function AuthenticatedPortal({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAuth();

  return (
    <>
      <SessionRenewal />
      <div className="grid grid-rows-[auto_1fr] grid-cols-[1fr_auto] h-screen">
        <div className="col-span-1 max-h-25 h-full">
          <PortalHeader />
        </div>
        <div></div>
        <main className="row-span-1 h-full overflow-y-auto">{children}</main>
      </div>
    </>
  );
}
