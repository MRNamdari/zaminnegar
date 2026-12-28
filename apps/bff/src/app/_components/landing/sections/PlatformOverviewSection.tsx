import type { FC } from 'react';
import { BadgeCheck, FileStack, MapPinned, UsersRound } from 'lucide-react';
import FeatureGrid from '../shared/FeatureGrid';
import SectionContainer from '../shared/SectionContainer';
import SectionHeading from '../shared/SectionHeading';
import StatCard from '../shared/StatCard';

const PlatformOverviewSection: FC = () => (
  <SectionContainer id="overview" dir="rtl" className="pb-14 pt-16">
    <SectionHeading
      eyebrow="یک بستر، همه اطلاعات زمین"
      title="مدیریت جامع اراضی در یک بستر یکپارچه"
      description="از ثبت محدوده‌ها تا پیگیری مالکیت و گزارش‌گیری؛ همه‌چیز برای تصمیم‌گیری دقیق‌تر، کنار هم قرار گرفته است."
    />
    <FeatureGrid
      columns={4}
      items={[
        {
          icon: MapPinned,
          title: 'مدیریت نقشه',
          description: 'نمایش و ویرایش مرزها با اطلاعات مکانی دقیق.',
        },
        {
          icon: UsersRound,
          title: 'مدیریت مالکیت',
          description: 'ثبت مالک‌ها و سهم هر فرد در هر قطعه.',
        },
        {
          icon: FileStack,
          title: 'اسناد منظم',
          description: 'دسترسی سریع به مدارک مرتبط با هر زمین.',
        },
        {
          icon: BadgeCheck,
          title: 'اطلاعات قابل اتکا',
          description: 'سوابق روشن و دسترسی کنترل‌شده برای تیم‌ها.',
        },
      ]}
    />
    <div className="neu neu-inset neu-depth-xs neu-surface-[#eaece4] neu-shadow-dark-[#d2d4cb] neu-shadow-light-white mt-10 grid grid-cols-2 divide-x divide-[#dce2d7] rounded-3xl py-3 sm:grid-cols-4">
      <StatCard icon={MapPinned} value="۵۰۰+" label="پروژه فعال" />
      <StatCard icon={BadgeCheck} value="۹۸٪" label="دقت اطلاعات" />
      <StatCard icon={MapPinned} value="۲۵۰ هزار" label="هکتار زمین" />
      <StatCard icon={UsersRound} value="۱۰ هزار+" label="مالک و بهره‌بردار" />
    </div>
  </SectionContainer>
);

export default PlatformOverviewSection;
