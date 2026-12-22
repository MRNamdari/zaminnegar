import DashboardHeader from '../_components/dashboard/DashboardHeader';
import { SessionRenewal } from '../_components/providers/SessionRenewal';
import { requireAuth } from '../_lib/auth/auth';
import { redirect } from 'next/navigation';

export default async function AuthenticatedDashboard({
  children,
  navigation
}: {
  children: React.ReactNode;
  navigation: React.ReactNode
}) {
  const currentUser = await requireAuth();

  // Redirect owners to their dedicated portal
  if (currentUser.ownerId) redirect('/portal')
  /**
   * @todo currently there's no implementation for documents in backend
   */

  return (
    <>
      <SessionRenewal />
      <div className="grid grid-rows-[auto_1fr] grid-cols-[1fr_auto] h-screen">
        <div className="col-span-1 max-h-25 h-full">
          <DashboardHeader />
        </div>
        {navigation}
        <main className="row-span-1 h-full overflow-y-auto">{children}</main>
      </div>
    </>
  );
}
