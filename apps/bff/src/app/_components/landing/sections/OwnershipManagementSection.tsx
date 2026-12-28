import type { FC } from 'react';
import { Check, CircleUserRound, FileCheck2, UsersRound } from 'lucide-react';
import SectionContainer from '../shared/SectionContainer';
import SectionHeading from '../shared/SectionHeading';

const OwnershipManagementSection: FC = () => (
  <SectionContainer id="ownership" dir="rtl" className="grid items-center gap-12 lg:grid-cols-2">
    <div>
      <SectionHeading
        eyebrow="مدیریت مالکیت"
        title="مالکیت‌ها را شفاف و منظم ثبت کنید"
        description="اطلاعات مالکان و سهم هرکدام را به قطعه مربوط متصل کنید تا جزئیات مالکیت همیشه قابل پیگیری باشد."
      />
      <ul className="space-y-4 text-sm leading-7 text-[#53665a] sm:text-base">
        <li className="flex items-center gap-3"><Check className="text-emerald-700" size={18} />ثبت چند مالک برای یک قطعه</li>
        <li className="flex items-center gap-3"><Check className="text-emerald-700" size={18} />نمایش درصد سهم هر مالک</li>
        <li className="flex items-center gap-3"><Check className="text-emerald-700" size={18} />دسترسی سریع از پرونده زمین</li>
      </ul>
    </div>
    <div className="neu neu-depth-md neu-surface-[#f5f3ed] neu-shadow-dark-[#d8d6cd] neu-shadow-light-white rounded-[2rem] p-5 sm:p-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <p className="text-xs text-[#77857b]">پرونده قطعه</p>
          <h3 className="mt-1 text-xl font-black text-[#183d2d]">قطعه شماره ۱۲۴</h3>
        </div>
        <span className="neu neu-depth-xs neu-surface-[#e7f3d8] neu-shadow-dark-[#cad8b7] neu-shadow-light-white rounded-xl p-3 text-emerald-800"><FileCheck2 size={22} /></span>
      </div>
      <div className="neu neu-inset neu-depth-xs neu-surface-[#eceee7] neu-shadow-dark-[#d2d4cc] neu-shadow-light-white rounded-2xl p-4">
        <div className="mb-4 flex items-center justify-between text-sm font-bold text-[#455b4d]">
          <span className="flex items-center gap-2"><UsersRound size={17} />مالکان قطعه</span>
          <span className="text-xs font-medium text-[#829087]">۲ نفر</span>
        </div>
        {[
          ['مریم احمدی', '۶۰٪', 'bg-emerald-700'],
          ['رضا کریمی', '۴۰٪', 'bg-lime-600'],
        ].map(([name, share, color]) => (
          <div key={name} className="flex items-center gap-3 border-t border-[#e7eae2] py-4">
            <span className="neu neu-depth-xs neu-surface-[#f5f3ed] neu-shadow-dark-[#d8d6cd] neu-shadow-light-white flex size-10 items-center justify-center rounded-full text-emerald-800"><CircleUserRound size={20} /></span>
            <span className="flex-1 text-sm font-semibold text-[#455b4d]">{name}</span>
            <span className="text-sm font-black text-[#244b35]">{share}</span>
            <span className={`size-2.5 rounded-full ${color}`} />
          </div>
        ))}
      </div>
      <div className="mt-5 flex items-center gap-2 text-xs font-medium text-emerald-800">
        <Check size={15} />
        مجموع سهم‌ها برابر با ۱۰۰٪ است
      </div>
    </div>
  </SectionContainer>
);

export default OwnershipManagementSection;
