import DashboardNavigation, { NavigationItem } from "@/app/_components/dashboard/DashboardNavigation";
import { requireAuth } from "@/app/_lib/auth/auth";
import { requirePermission } from "@/app/features/auth/require-permission";
import { Resource, Action } from "@zaminnegar/api/permissions";

export default async function Navigation() {
      const currentUser = await requireAuth();
      const navItems: (NavigationItem & {
        permission: Readonly<[Resource, Action]>;
      })[] = [
        {
          resource: 'projects',
          label: 'پروژه‌ها',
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
          label: 'نقش‌ها',
          href: '/dashboard/access-management',
          permission: [Resource.role, Action.read] as const,
        },
        {
          resource: 'documents',
          label: 'مدارک',
          href: '/dashboard/documents',
          permission: [Resource.ownership, Action.read] as const,
        },
      ].filter(({ permission }) =>
        requirePermission(currentUser, permission[0], permission[1]),
      );
    return <DashboardNavigation items={navItems} />;}
