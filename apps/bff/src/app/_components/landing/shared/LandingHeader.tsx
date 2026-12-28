'use client';
import type { FC } from 'react';
import Link from 'next/link';
import { CircleUserRound, Map } from 'lucide-react';

const navigationItems = [
  { href: '#home', label: 'خانه' },
  { href: '#overview', label: 'امکانات' },
  { href: '#solutions', label: 'راهکارها' },
  { href: '#security', label: 'امنیت' },
  { href: '#about', label: 'درباره ما' },
];

const LandingHeader: FC = () => {
  return (
    <header
      dir="rtl"
      style={{ maskImage: 'linear-gradient(180deg, black 75%, transparent)' }}
      className="fixed left-1/2 pt-4 pb-5 lg:pb-20 z-40 w-full -translate-x-1/2 sm:py-6 backdrop-blur-sm"
    >
      <div className="w-full mx-auto max-w-7xl grid grid-cols-[1fr_auto] sm:grid-cols-[1fr_auto_1fr] items-center gap-2 px-1 sm:px-4">
        <button
          type="button"
          onClick={() =>
            document.querySelector('#home')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
          }
          className="neu neu-depth-xs neu-interactive neu-surface-[#f5f3ed] neu-shadow-light-white flex w-fit items-center gap-2 rounded-full px-3 py-2 font-black text-[#173b29] sm:px-4"
        >
          <Map size={20} className="text-emerald-700" />
          زمین‌نگار
        </button>
        <nav
          aria-label="پیمایش اصلی"
          className="neu neu-depth-xs neu-surface-[#f5f3ed] hidden items-center justify-center gap-1 rounded-full p-1 font-medium text-[#405448] sm:flex"
        >
          {navigationItems.map(({ href, label }) => (
            <button
              key={href}
              type="button"
              className="neu neu-flat neu-depth-xs neu-interactive neu-surface-[#f5f3ed] rounded-full px-3 py-2 text-sm text-[#405448] hover:text-emerald-900"
              onClick={() =>
                document.querySelector(href)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
              }
            >
              {label}
            </button>
          ))}
        </nav>
        <Link
          className="neu neu-flat neu-surface-[#123b2b] flex items-center gap-2 justify-self-end rounded-full px-4 py-2.5 text-sm font-bold text-lime-200 transition-colors hover:bg-[#1a5038]"
          href={'/login'}
        >
          <CircleUserRound size={18} />
          ورود به سامانه
        </Link>
      </div>
    </header>
  );
};

export default LandingHeader;
