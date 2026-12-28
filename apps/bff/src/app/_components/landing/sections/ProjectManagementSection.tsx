import type { FC } from 'react';
import { ArrowUpRight, CalendarDays, Map, MoreHorizontal } from 'lucide-react';
import SectionContainer from '../shared/SectionContainer';
import SectionHeading from '../shared/SectionHeading';

const ProjectManagementSection: FC = () => (
  <SectionContainer id="projects" dir="rtl" className="rounded-[2.5rem] bg-[#e9ece3]">
    <div className="grid items-center gap-10 lg:grid-cols-[0.8fr_1.2fr]">
      <div>
        <SectionHeading
          eyebrow="مدیریت پروژه‌ها"
          title="همه پروژه‌ها، یک نمای روشن"
          description="وضعیت محدوده‌ها و زمان‌بندی فعالیت‌ها را کنار هم ببینید تا مسیر پیشرفت پروژه همیشه مشخص باشد."
        />
        <div className="flex flex-wrap gap-3 text-sm font-semibold text-[#41584a]">
          <span className="rounded-full bg-white/80 px-4 py-2">پیگیری پیشرفت</span>
          <span className="rounded-full bg-white/80 px-4 py-2">مدیریت اعضا</span>
          <span className="rounded-full bg-white/80 px-4 py-2">دسترسی متمرکز</span>
        </div>
      </div>
      <div className="neu neu-depth-md neu-surface-[#f5f3ed] neu-shadow-dark-[#d8d6cd] neu-shadow-light-white rounded-3xl p-5 sm:p-7">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <p className="text-sm text-[#78867c]">پروژه‌های اخیر</p>
            <h3 className="mt-1 text-xl font-black text-[#183d2d]">فضای کاری شما</h3>
          </div>
          <span aria-hidden="true" className="rounded-full p-2 text-[#78867c]">
            <MoreHorizontal size={20} />
          </span>
        </div>
        <div className="space-y-3">
          {[
            ['سامان‌دهی اراضی دشت سبز', 'در حال اجرا', 72,'۷۲٪', 'bg-emerald-600'],
            ['پایش مزارع شمالی', 'در حال بررسی', 48,'۴۸٪', 'bg-lime-600'],
            ['ثبت قطعات منطقه مرکزی', 'تکمیل شده', 100,'۱۰۰٪', 'bg-teal-700'],
          ].map(([name, status, progress, progressLabel, color]) => (
            <div key={name} data-landing-card="" className="neu neu-inset neu-depth-xs neu-surface-[#f0f1eb] neu-shadow-dark-[#d7d9d1] neu-shadow-light-white rounded-xl p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h4 className="font-bold text-[#274638]">{name}</h4>
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-[#7c8980]">
                    <CalendarDays size={14} />
                    به‌روزرسانی اخیر
                  </p>
                </div>
                <span className="rounded-full bg-[#f0f4e9] px-3 py-1 text-xs font-semibold text-emerald-800">{status}</span>
              </div>
              <div className="mt-4 flex items-center gap-3">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#edf0e8]">
                  <div className={`h-full rounded-full ${color}`} style={{ width: progress+"%" }} />
                </div>
                <span className="text-xs font-bold text-[#617166]">{progressLabel}</span>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-center gap-2 text-xs font-semibold text-emerald-800">
          <Map size={15} />
          نمایش محدوده پروژه روی نقشه
          <ArrowUpRight size={14} className="mr-auto" />
        </div>
      </div>
    </div>
  </SectionContainer>
);

export default ProjectManagementSection;
