'use client';
import { useId, type FC } from 'react';
import { Map } from 'lucide-react';

const footerLinks = [
  ['خانه', '#home'],
  ['امکانات', '#overview'],
  ['راهکارها', '#solutions'],
  ['نقشه', '#map'],
  ['درباره ما', '#about'],
] as const;

const LandingFooter: FC = () => { 
  const id = useId();
  return (
    <footer dir="rtl" className="relative snap-end isolate overflow-hidden text-white">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 1440 320"
        width="100%"
        height="auto"
        preserveAspectRatio="none"
        className="block w-full -mb-1"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="wg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#A8D957" />
            <stop offset="100%" stopColor="#082D25" />
          </linearGradient>
          <filter id={id + '1'}>
            <feGaussianBlur in="SourceGraphic" stdDeviation={2} />
          </filter>
          <filter id={id + '2'}>
            <feGaussianBlur in="SourceGraphic" stdDeviation={4} />
          </filter>
        </defs>

        <path
          d="M 0 161.60 C 48 171.05, 192 205.86, 288 218.31 C 384 230.75, 480 232.25, 576 236.26 C 672 240.26, 768 255.28, 864 242.35 C 960 229.42, 1056 171.48, 1152 158.69 C 1248 145.89, 1392 164.45, 1440 165.60 L 1440 320 L 0 320 Z"
          fill="url(#wg)"
          fillOpacity="1"
          />

        <path
          d="M 0 180.15 C 48 179.22, 192 181.93, 288 174.58 C 384 167.23, 480 139.56, 576 136.04 C 672 132.52, 768 147.18, 864 153.46 C 960 159.74, 1056 178, 1152 173.70 C 1248 169.40, 1392 135.35, 1440 127.68 L 1440 320 L 0 320 Z"
          fill="url(#wg)"
          fillOpacity="0.5"
          filter={`url(#${id + '1'})`}
          />

        <path
          d="M 0 175.06 C 48 174.54, 192 178.30, 288 171.95 C 384 165.60, 480 145.52, 576 136.96 C 672 128.40, 768 120.05, 864 120.57 C 960 121.09, 1056 138.02, 1152 140.09 C 1248 142.17, 1392 134.18, 1440 133 L 1440 320 L 0 320 Z"
          fill="url(#wg)"
          fillOpacity="0.33"
          filter={`url(#${id + '2'})`}
        />
      </svg>
      <div className="bg-[#082b20]">
        <div className="mx-auto max-w-7xl px-5 pb-7 pt-28 sm:px-8 lg:px-12 lg:pt-36">
          <div className="grid gap-10 border-b border-white/15 pb-10 sm:grid-cols-[1fr_auto] sm:items-center">
            <div>
              <button
                type="button"
                onClick={() =>
                  document.querySelector('#home')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                }
                className="inline-flex items-center gap-3 text-2xl font-black"
              >
                <span className="flex size-11 items-center justify-center rounded-xl bg-[#baff38] text-[#0d3425]">
                  <Map size={25} />
                </span>
                زمین‌نگار
              </button>
              <p className="mt-4 max-w-md text-sm leading-7 text-white/65">
                سامانه هوشمند مدیریت اراضی کشاورزی؛ برای ارتباط بهتر میان زمین،
                داده و تصمیم.
              </p>
            </div>
            <nav
              aria-label="پیوندهای پایانی"
              className="flex flex-wrap gap-x-6 gap-y-3 text-sm text-white/75"
            >
              {footerLinks.map(([label, href]) => (
                <button
                  key={href}
                  type="button"
                  onClick={() =>
                    document.querySelector(href)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                  }
                  className="transition hover:text-lime-300"
                >
                  {label}
                </button>
              ))}
            </nav>
          </div>
          <div className="flex flex-col gap-3 pt-6 text-xs text-white/55 sm:flex-row sm:items-center sm:justify-between">
            <p>زمین‌نگار · همراهی برای مدیریت پایدار اراضی</p>
            <p>تمامی حقوق این سامانه محفوظ است.</p>
          </div>
        </div>
      </div>
    </footer>
  );}

export default LandingFooter;
