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
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 1000 640"
      role="img"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 h-full w-full"
      aria-label="مرزهای قطعات کشاورزی روی نقشه"
    >
      <defs>
        <clipPath id="map-clip">
          <rect x="0" y="0" width="1000" height="640" />
        </clipPath>
      </defs>
      <g clipPath="url(#map-clip)">
        <rect x="0" y="0" width="1000" height="640" fill="#4f7450" />
        <polygon points="548,0 1000,0 1000,640 904,640" fill="#487148" />
        <polygon
          points="730,180 1000,80 1000,320 790,410"
          fill="#527b52"
          opacity="0.65"
        />
        <polygon
          points="810,380 1000,290 1000,640 920,640"
          fill="#5e875c"
          opacity="0.55"
        />
        <polygon points="0,333 120,322 233,622 0,640" fill="#8b7a68" />
        <polygon
          points="233,622 290,558 430,540 550,513 684,445 777,434 904,640 233,640"
          fill="#9c8b78"
        />
        <polygon
          points="528,528 590,490 660,640 578,640"
          fill="#6f5b49"
          opacity="0.6"
        />
        <polygon points="526,0 552,0 912,640 872,640" fill="#7c6e60" />
        <line
          x1="538"
          y1="0"
          x2="890"
          y2="640"
          stroke="#5b5046"
          strokeWidth="6"
        />
        <line
          x1="548"
          y1="0"
          x2="904"
          y2="640"
          stroke="#22b14c"
          strokeWidth="2.5"
        />
        <polygon
          points="243,0 536,0 758,408 724,432 684,445 648,456 618,468 582,488 550,513 526,530 490,538 430,540 380,543 330,548 290,558 260,580 233,622 195,585 160,555 132,530 100,505 75,480 55,452 48,428 52,412 78,392 105,370 118,355 118,342 100,326 82,322 40,328 0,333 0,88"
          fill="#388ea6"
          fillOpacity="0.52"
          stroke="#2580e8"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <g stroke="#2a687a" strokeWidth="1.5" opacity="0.45">
          <line x1="185" y1="365" x2="625" y2="160" />
          <line x1="295" y1="485" x2="705" y2="290" />
          <line x1="120" y1="160" x2="310" y2="545" />
          <line x1="391" y1="102" x2="590" y2="480" />
          <line x1="470" y1="65" x2="660" y2="430" />
        </g>
        <g
          fill="#b8b535"
          fillOpacity="0.48"
          stroke="#f0d82c"
          strokeWidth="2.5"
          strokeLinejoin="round"
        >
          <polygon points="238,174 262,163 321,283 299,294" />
          <polygon points="262,163 283,152 342,273 321,283" />
          <polygon points="283,152 303,143 362,263 342,273" />
          <polygon points="303,143 391,102 457,218 362,263" />
        </g>

        <polygon
          points="605,313 678,275 757,408 684,445"
          fill="#b8b535"
          fillOpacity="0.48"
          stroke="#f0d82c"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      </g>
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
          <span
            className="size-3 rounded-sm"
            style={{ backgroundColor: color }}
          />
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
