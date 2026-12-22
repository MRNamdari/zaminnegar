'use client';
import { startTransition, useEffect, useState, ViewTransition } from 'react';
import { usePathname } from 'next/navigation';
import {
  FileText,
  LayoutGrid,
  LayoutPanelLeft,
  LayoutPanelTop,
  Map as MapIcon,
  ShieldCheck,
  UserRound,
  VectorPolygon,
} from 'lucide-react';
import Link from 'next/link';

export type NavigationItem = {
  index?: number;
  resource: string;
  label: string;
  href: string;
};

const navigationItemsIcons = new Map([
  ['projects', LayoutGrid],
  ['map', MapIcon],
  ['owners', UserRound],
  ['regions', VectorPolygon],
  ['blocks', LayoutPanelLeft],
  ['parcels', LayoutPanelTop],
  ['documents', FileText],
  ['access-management', ShieldCheck],
]);

export default function DashboardNavigation({
  items,
}: {
  items: NavigationItem[];
}) {
  const pathName = usePathname();
  const [index, setIndex] = useState<number>();
  useEffect(() => {
    startTransition(() => {
      for (let key = 0; key < items.length; key++) {
        if (pathName.includes(items[key].href)) {
          setIndex(key);
          break;
        }
      }
    });
  }, [pathName]);
  return (
    <aside className="bg-black w-fit sm:w-auto sm:min-w-28 sm:max-w-1 row-span-2 h-full">
      <div className="flex flex-col items-center w-full mt-3 gap-2 px-3">
        <Link
          href="/dashboard"
          className="dark "
        >
          <MapIcon className="flex size-11 items-center justify-center rounded-3xl bg-action-primary p-3 stroke-action-secondary" />
        </Link>
        <h1 className="font-black text-white">زمین‌نگار</h1>
        <hr className="border-b-0.5 border-border/50 w-full my-2" />
      </div>
      <ul className="flex flex-col gap-4 w-full px-3 ">
        <ViewTransition enter="auto" exit="auto" default="none">
          {items.map((item, key) => {
            const Icon = navigationItemsIcons.get(item.resource);
            const selected = key === index;
            return (
              <Link
                key={key}
                href={item.href}
                aria-selected={selected}
                className={`
                neu
                neu-surface-black
                hover:neu-surface-zinc-900
                neu-shadow-light-zinc-700
                aria-selected:neu-flat
                aria-selected:neu-shadow-light-lime-600
                
                neu-light-bottom
                neu-flat
                neu-depth-sm
                
                neu-interactive
                group
                w-full min-w-11 p-3
                flex flex-col-reverse gap-1 items-center justify-between not-lg:justify-center
                rounded-lg
                text-white
                font-medium
                aria-selected:bg-action-primary
                aria-selected:font-bold
                aria-selected:text-black-fixed
            `}
              >
                <span className="not-lg:hidden text-sm">{item.label}</span>
                {Icon && (
                  <Icon className="text-current w-6 h-6 shrink-0 stroke-[1.5]" />
                )}
              </Link>
            );
          })}
        </ViewTransition>
      </ul>
    </aside>
  );
}
