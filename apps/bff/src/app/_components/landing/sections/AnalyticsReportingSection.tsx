import type { FC } from 'react';
import { ArrowDownLeft, ChartNoAxesCombined, Sprout, Wheat } from 'lucide-react';
import SectionContainer from '../shared/SectionContainer';
import SectionHeading from '../shared/SectionHeading';
import StatCard from '../shared/StatCard';

const AnalyticsReportingSection: FC = () => (
  <SectionContainer id="analytics" dir="rtl" className="grid items-center gap-12 lg:grid-cols-[0.8fr_1.2fr]">
    <div>
      <SectionHeading
        eyebrow="گزارش و تحلیل"
        title="از داده‌های زمین، تصمیم بهتر بسازید"
        description="نمای کلی پروژه‌ها و اراضی را با شاخص‌های ساده دنبال کنید و روندها را سریع‌تر بشناسید."
      />
      <div className="inline-flex items-center gap-2 rounded-full bg-[#e5f3d3] px-4 py-2 text-sm font-bold text-emerald-800">
        <ChartNoAxesCombined size={17} />
        گزارش‌های قابل فهم و کاربردی
      </div>
    </div>
    <div className="neu neu-depth-md neu-surface-[#f5f3ed] neu-shadow-dark-[#d8d6cd] neu-shadow-light-white rounded-xl p-5 sm:p-7">
      <div className="mb-5 flex items-start justify-between">
        <div>
          <p className="text-xs text-[#77857b]">نمای کلی اراضی</p>
          <h3 className="mt-1 text-xl font-black text-[#183d2d]">گزارش پروژه‌ها</h3>
        </div>
        <span className="rounded-xl bg-[#f2f5ed] p-2 text-[#718078]"><ArrowDownLeft size={18} /></span>
      </div>
      <div className="neu neu-inset neu-depth-xs neu-surface-[#eceee7] neu-shadow-dark-[#d2d4cc] neu-shadow-light-white grid grid-cols-2 divide-x divide-[#d9ddd4] rounded-xl py-2">
        <StatCard icon={Wheat} value="۲۵۰هزار" label="هکتار اراضی" />
        <StatCard icon={Sprout} value="۵۰۰+" label="پروژه ثبت‌شده" />
      </div>
      <div className="mt-7">
        <div className="mb-4 flex items-center justify-between text-xs font-semibold text-[#6f7e73]">
          <span>توزیع اراضی در پروژه‌ها</span>
          <span>به تفکیک منطقه</span>
        </div>
        <div className="neu neu-inset neu-depth-xs neu-surface-[#eceee7] neu-shadow-dark-[#d2d4cc] neu-shadow-light-white flex h-36 items-end gap-3 rounded-xl px-5 pt-5 sm:h-44 sm:gap-5">
          {[
            ['منطقه ۱', '48%', 'bg-emerald-700'],
            ['منطقه ۲', '76%', 'bg-lime-600'],
            ['منطقه ۳', '61%', 'bg-teal-600'],
            ['منطقه ۴', '88%', 'bg-emerald-800'],
            ['منطقه ۵', '56%', 'bg-lime-700'],
          ].map(([label, height, color]) => (
            <div key={label} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
              <div className={`w-full max-w-10 rounded-t-xl rounded-b-md ${color}`} style={{ height }} />
              <span className="whitespace-nowrap text-xs mb-2">{label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  </SectionContainer>
);

export default AnalyticsReportingSection;
