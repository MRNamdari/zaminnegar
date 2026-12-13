
'use client';

import { UserRound, LayoutPanelTop, FileUp } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function PortalNavigation() {
    const pathname = usePathname();

    const navItems = [
        {
            label: 'قطعات من',
            href: '/portal',
            icon: LayoutPanelTop,
        },
        {
            label: 'اطلاعات من',
            href: '/portal/info',
            icon: UserRound,
        },
        {
            label: 'آپلود مدارک',
            href: '/portal/documents',
            icon: FileUp,
        },
    ];

    return (
        <div dir="rtl" className="w-full">
            <div className="border-border border-b pb-5 flex items-center justify-between sm:justify-start sm:gap-5">
                {navItems.map((item) => {
                    const isActive = pathname === item.href;
                    const Icon = item.icon;

                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={`
                                group p-3 rounded-xl whitespace-nowrap
                                flex items-center gap-3 cursor-pointer
                                transition duration-300
                                flex-col-reverse text-sm
                                sm:flex-row sm:text-lg
                                ${
                                    isActive
                                        ? 'bg-black text-white'
                                        : 'bg-surface hover:bg-surface-hover/60'
                                }
                            `}
                        >
                            {item.label}
                            <Icon size={20} />
                        </Link>
                    );
                })}
            </div>
        </div>
    );
}
