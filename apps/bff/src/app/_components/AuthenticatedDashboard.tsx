import DashboardNavigation, {
  NavigationItem,
} from '../_components/dashboard/DashboardNavigation';
import DashboardHeader from '../_components/dashboard/DashboardHeader';
import { SessionRenewal } from '../_components/providers/SessionRenewal';
import { requireAuth } from '../_lib/auth/auth';
import { requirePermission } from '../features/auth/require-permission';
import { Action, Resource } from '@zaminnegar/api/permissions';
import { redirect } from 'next/navigation';

export default async function AuthenticatedDashboard({
  children,
}: {
  children: React.ReactNode;
}) {
  const currentUser = await requireAuth();

  // Redirect owners to their dedicated portal
  if (currentUser.ownerId) redirect('/portal')
  /**
   * @todo currently there's no implementation for documents in backend
   */
  const navItems: (NavigationItem & {
    permission: Readonly<[Resource, Action]>;
  })[] = [
    {
      resource: 'projects',
      label: 'پروژه ها',
      href: '/dashboard/projects',
      permission: [Resource.project, Action.read] as const,
    },
    {
      resource: 'map',
      label: 'نقشه',
      href: '/dashboard/map',
      permission: [Resource.boundary, Action.read] as const,
    },
    {
      resource: 'owners',
      label: 'مالکین',
      href: '/dashboard/owners',
      permission: [Resource.owner, Action.read] as const,
    },
    {
      resource: 'regions',
      label: 'مناطق',
      href: '/dashboard/regions',
      permission: [Resource.region, Action.read] as const,
    },
    {
      resource: 'blocks',
      label: 'بلوک‌ها',
      href: '/dashboard/blocks',
      permission: [Resource.block, Action.read] as const,
    },
    {
      resource: 'parcels',
      label: 'قطعات',
      href: '/dashboard/parcels',
      permission: [Resource.parcel, Action.read] as const,
    },
    {
      resource: 'access-management',
      label: 'نقش ها',
      href: '/dashboard/access-management',
      permission: [Resource.role, Action.read] as const,
    },
    {
      resource: 'documents',
      label: 'آپلود مدارک',
      href: '/dashboard/documents',
      permission: [Resource.ownership, Action.read] as const,
    },
  ].filter(
    ({ permission }) =>
      requirePermission(currentUser, permission[0], permission[1]),
  );
  return (
    <>
      <SessionRenewal />
      <div className="grid grid-rows-[auto_1fr] grid-cols-[1fr_auto] h-screen">
        <div className="col-span-1 max-h-25 h-full">
          <DashboardHeader />
        </div>
        <DashboardNavigation items={navItems} />
        <main className="row-span-1 h-full overflow-y-auto">{children}</main>
      </div>
    </>
  );
}
