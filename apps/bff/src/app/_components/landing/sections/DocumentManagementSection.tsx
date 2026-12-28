import type { FC } from 'react';
import { FileBadge2, FileText, FolderOpen, ScanLine } from 'lucide-react';
import FeatureGrid from '../shared/FeatureGrid';
import SectionContainer from '../shared/SectionContainer';
import SectionHeading from '../shared/SectionHeading';

const DocumentManagementSection: FC = () => (
  <SectionContainer id="documents" dir="rtl" className="rounded-[2.5rem] bg-[#e9ece3]">
    <SectionHeading
      eyebrow="مدیریت اسناد"
      title="مدارک زمین را کنار اطلاعاتش نگه دارید"
      description="برای هر پرونده، اسناد مرتبط را بایگانی کنید و هنگام نیاز بدون جست‌وجوی پراکنده به آن‌ها برسید."
    />
    <div className="grid items-center gap-10 lg:grid-cols-[1fr_1fr]">
      <FeatureGrid
        items={[
          {
            icon: FolderOpen,
            title: 'بایگانی منظم',
            description: 'دسته‌بندی مدارک ذیل پروژه‌ها و پرونده‌های زمین.',
          },
          {
            icon: FileBadge2,
            title: 'پیوند به پرونده',
            description: 'دسترسی به سند از صفحه قطعه یا مالک مرتبط.',
          },
          {
            icon: ScanLine,
            title: 'دسترسی سریع',
            description: 'مشاهده فهرست مدارک بدون خروج از فضای کاری.',
          },
          {
            icon: FileText,
            title: 'سوابق قابل پیگیری',
            description: 'سامان‌دهی فایل‌ها در کنار اطلاعات توصیفی.',
          },
        ]}
        columns={2}
      />
      <div data-landing-card="" className="neu neu-depth-md neu-surface-[#f5f3ed] neu-shadow-dark-[#d8d6cd] neu-shadow-light-white mx-auto w-full max-w-lg rounded-3xl p-5 sm:p-7">
        <div className="mb-5 flex items-center gap-3">
          <span className="neu neu-depth-xs neu-surface-[#e7f3d8] neu-shadow-dark-[#cad8b7] neu-shadow-light-white flex size-11 items-center justify-center rounded-2xl text-emerald-800"><FolderOpen size={22} /></span>
          <div>
            <h3 className="font-black text-[#183d2d]">اسناد قطعه ۱۲۴</h3>
            <p className="mt-1 text-xs text-[#77857b]">پرونده دشت سبز</p>
          </div>
        </div>
        <div className="space-y-3">
          {[
            ['سند مالکیت.pdf', 'PDF · ۲٫۴ مگابایت'],
            ['نقشه ثبتی.jpg', 'تصویر · ۱٫۱ مگابایت'],
            ['صورت‌جلسه بازدید.pdf', 'PDF · ۸۶۰ کیلوبایت'],
          ].map(([name, info]) => (
            <div key={name} data-landing-card="" className="neu neu-inset neu-depth-xs neu-surface-[#f0f1eb] neu-shadow-dark-[#d7d9d1] neu-shadow-light-white flex items-center gap-3 rounded-2xl p-3">
              <span className="neu neu-depth-xs neu-surface-[#f5f3ed] neu-shadow-dark-[#d8d6cd] neu-shadow-light-white flex size-10 items-center justify-center rounded-xl text-emerald-800"><FileText size={19} /></span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-[#405448]">{name}</p>
                <p className="mt-1 text-[11px] text-[#87938a]">{info}</p>
              </div>
              <span className="size-2 rounded-full bg-lime-500" />
            </div>
          ))}
        </div>
      </div>
    </div>
  </SectionContainer>
);

export default DocumentManagementSection;
