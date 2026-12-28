import type { FC } from 'react';
import { Link2, MapPinned } from 'lucide-react';
import Link from 'next/link';
import MapShowcase from './MapShowcase';

const DashboardShowcase: FC = () => (
  <figure data-landing-card="" className="neu neu-depth-lg neu-surface-[#f5f3ed] neu-shadow-dark-[#d8d6cd] neu-shadow-light-white overflow-hidden rounded-[2rem] p-3 sm:p-5">
    <figcaption className="mb-4 flex items-center justify-between gap-4 px-1">
      <div className="flex items-center gap-3">
        <span className="neu neu-depth-xs neu-surface-[#e7f3d8] neu-shadow-dark-[#cad8b7] neu-shadow-light-white flex size-10 items-center justify-center rounded-xl text-emerald-800">
          <MapPinned size={20} />
        </span>
        <div>
          <p className="font-extrabold text-[#183d2d]">نقشه مدیریت اراضی</p>
          <p className="mt-1 text-xs text-[#77857b]">نمایی از داشبورد زمین‌نگار</p>
        </div>
      </div>
      <Link
        href="/dashboard/map"
        aria-label="ورود به نقشه داشبورد"
        className="neu neu-depth-xs neu-interactive neu-surface-[#f5f3ed] rounded-full p-2 text-emerald-800"
      >
        <Link2 size={18} />
      </Link>
    </figcaption>
    <MapShowcase />
  </figure>
);

export default DashboardShowcase;
