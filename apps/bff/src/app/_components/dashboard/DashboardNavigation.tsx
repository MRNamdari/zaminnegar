'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  FileText,
  LayoutGrid,
  LayoutPanelLeft,
  LayoutPanelTop,
  LucideIcon,
  Map as MapIcon,
  ShieldCheck,
  UserRound,
  VectorPolygon,
} from 'lucide-react';

export type NavigationItem = {
  index?: number;
  resource: string;
  label: string;
  href: string;
};



const navigationItemsIcons = new Map([
['projects',  LayoutGrid ],
['map',  MapIcon ],
['owners',  UserRound ],
['regions',  VectorPolygon ],
['blocks',  LayoutPanelLeft ],
['parcels',  LayoutPanelTop ],
['documents',  FileText ],
['access-management',  ShieldCheck ]])

export default function DashboardNavigation({items}: {items: NavigationItem[]}) {
  const pathName = usePathname();
  return (
    <aside className="bg-black-fixed w-fit sm:w-auto sm:min-w-28 sm:max-w-1 row-span-2 h-full">
      <div className='flex flex-col items-center mt-3 gap-2 border-b border-border mx-3 pb-3'>
        <MapIcon className="flex size-11 items-center justify-center rounded-3xl bg-action-primary p-3 stroke-action-secondary" />
        <h1 className="font-black text-white">زمین نگار</h1>
      </div>
      <ul className="flex flex-col gap-2 w-full p-2 ">
        {items.map((item, key) =>
          {
            const Icon = navigationItemsIcons.get(item.resource)
            if (!Icon) return null;
            return <Link
            aria-selected={pathName.includes(item.href)}
            className={`
                group
                w-full min-w-11 p-3
                flex flex-col-reverse gap-1 items-center justify-between not-lg:justify-center
                rounded-lg
                text-white
                font-medium
                transition-colors duration-300 ease-in-out
                aria-selected:bg-action-primary
                aria-selected:font-bold
                aria-selected:text-black-fixed
                hover:bg-coal-fixed
            `}
            key={key}
            href={item.href}
          >
            <span className="not-lg:hidden text-sm">{item.label}</span>

            <Icon className="text-current w-6 h-6 shrink-0 stroke-[1.5]" />
          </Link>}
        )}
      </ul>
    </aside>
  );
}
