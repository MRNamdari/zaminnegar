import type { FC } from 'react';
import { Layers3, LocateFixed, Minus, Plus, Search } from 'lucide-react';

const MapShowcase: FC = () => (
  <div
    dir="rtl"
    className="bg-[#dce5d5] relative isolate min-h-90 overflow-hidden rounded-lg sm:min-h-115"
    aria-label="پیش‌نمایش نقشه مدیریت اراضی"
  >
    <div className="absolute inset-0 bg-[linear-gradient(135deg,#d8e4d3_0%,#e6e3cd_48%,#cbd9c2_100%)]" />
    <div className="absolute inset-0 opacity-60 bg-[linear-gradient(30deg,transparent_48%,#fff_49%,#fff_50%,transparent_51%),linear-gradient(120deg,transparent_48%,#fff_49%,#fff_50%,transparent_51%)] bg-size-[92px_78px]" />
    <svg
      className="absolute inset-0 h-full w-full"
      viewBox="0 0 900 520"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label="مرزهای قطعات کشاورزی روی نقشه"
    >
      <path d="M55 44 282 18l82 92-44 145-225 6-58-96Z" fill="#88b962" fillOpacity=".72" stroke="#f9fff2" strokeWidth="4" />
      <path d="m364 22 198 34 61 116-94 111-209-28 44-145Z" fill="#70a95c" fillOpacity=".74" stroke="#f9fff2" strokeWidth="4" />
      <path d="m112 261 208-6 100 107-70 119-240-13-54-107Z" fill="#a9c975" fillOpacity=".8" stroke="#f9fff2" strokeWidth="4" />
      <path d="m420 283 109-111 192 28 75 129-132 126-214 16-100-119Z" fill="#91bc68" fillOpacity=".8" stroke="#f9fff2" strokeWidth="4" />
      <path d="m604 62 190 33 44 104-117 1-98-28Z" fill="#d6b979" fillOpacity=".8" stroke="#fff9eb" strokeWidth="4" />
      <path d="m388 192 120-26 65 69-70 81-127-29Z" fill="#c5df61" fillOpacity=".95" stroke="#2d713a" strokeWidth="5" />
      <path d="m388 192 54 95m66-121-25 150m90-81-185 31" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="3" />
      <path d="M4 383c150-72 277-63 411 9s272 69 485-16" fill="none" stroke="#d8b66a" strokeWidth="12" strokeOpacity=".8" />
      <path d="M4 383c150-72 277-63 411 9s272 69 485-16" fill="none" stroke="#fff6df" strokeWidth="3" />
    </svg>
    <div className="bg-[#f5f3ed] absolute right-4 top-4 w-44 rounded-md p-3 sm:w-52">
      <div className="mb-3 flex items-center gap-2 text-sm font-bold text-[#173b29]">
        <Layers3 size={17} className="text-emerald-700" />
        لایه‌های نقشه
      </div>
      {[
        ['مناطق', '#37834c'],
        ['بلوک‌ها', '#3e91bb'],
        ['قطعه‌ها', '#ccaa35'],
      ].map(([label, color]) => (
        <div
          key={label}
          className="flex items-center justify-between border-t border-[#edf0e8] py-2 text-xs font-medium text-[#405448]"
        >
          <span>{label}</span>
          <span className="size-3 rounded-sm" style={{ backgroundColor: color }} />
        </div>
      ))}
      <p className="mt-1 text-[10px] text-[#809087]">۳ سطح اطلاعات مکانی</p>
    </div>
    <div className="bg-[#f5f3ed] absolute left-4 top-4 hidden rounded-md p-3 sm:block">
      <div className="bg-[#eaede4] flex items-center gap-2 rounded-md px-3 py-2 text-xs text-[#718078]">
        <Search size={14} />
        جست‌وجوی قطعه یا منطقه
      </div>
      <div className="mt-3 flex items-center gap-2 text-xs font-bold text-[#173b29]">
        <span className="size-2 rounded-full bg-lime-500" />
        پروژه دشت سبز
      </div>
    </div>
    <div className="bg-[#f5f3ed] absolute bottom-4 left-4 flex flex-col overflow-hidden rounded-md">
      {[Plus, Minus, LocateFixed].map((Icon, index) => (
        <span
          key={index}
          className={`flex size-10 items-center justify-center text-[#385344] ${index > 0 ? 'border-t border-[#dfe3d9]' : ''}`}
        >
          <Icon size={17} />
        </span>
      ))}
    </div>
    <div className="bg-[#f5f3ed] absolute bottom-4 right-4 rounded-md px-4 py-3">
      <p className="text-xs font-bold text-[#173b29]">قطعه شماره ۱۲۴</p>
      <p className="mt-1 text-[10px] text-[#718078]">مساحت: ۲٫۸ هکتار</p>
    </div>
  </div>
);

export default MapShowcase;
