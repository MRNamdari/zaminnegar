
'use client';

import { UserRound, LayoutPanelTop, FileUp, MapIcon } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function PortalNavigation() {
    const pathname = usePathname();

    const navItems = [
        {
            label: 'قطعات من',
            href: '/portal/parcels',
            icon: LayoutPanelTop,
        },
        {
            label: 'اطلاعات من',
            href: '/portal/me',
            icon: UserRound,
        },
        {
            label: 'مدارک',
            href: '/portal/documents',
            icon: FileUp,
        },
        {
            label: 'درخواست‌ها',
            href: '/portal/complaints',
            icon: FileUp,
        },
    ];

    return (
        <aside dir='rtl' className="bg-black-fixed lg:w-fit w-full row-span-2 not-lg:row-start-3 h-full not-lg:rounded-xl">
          <div className='flex flex-col not-lg:hidden not-lg:justify-center items-center mt-3 gap-2 border-b border-border mx-3 pb-3'>
            <MapIcon className="flex size-11 items-center justify-center rounded-3xl bg-action-primary p-3 stroke-action-secondary" />
            <h1 className="font-black text-white">زمین نگار</h1>
          </div>
          <ul className="flex lg:flex-col lg:gap-2 gap-1 w-full p-2 ">
            {navItems.map((items, key) =>
              {
                const Icon = items.icon;
                return <Link
                aria-selected={pathname.includes(items.href)}
                className={`
                    group
                    w-full min-w-11 md:p-3
                    flex flex-col-reverse gap-1 items-center justify-between not-lg:justify-center
                    rounded-lg
                    text-white
                    font-medium
                    transition-colors duration-300 ease-in-out
                    aria-selected:bg-action-primary
                    aria-selected:font-bold
                    aria-selected:text-black-fixed
                    hover:bg-coal-fixed
                    p-2
                `}
                key={key}
                href={items.href}
              >
                <span className="text-xs lg:text-sm">{items.label}</span>

                <Icon className="text-current w-5 h-5 md:w-6 md:h-6 shrink-0 stroke-[1.5]" />
              </Link>}
            )}
          </ul>
        </aside>
      );
}
