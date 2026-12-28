import type { FC } from 'react';
import {
  ArrowLeft,
  Check,
  Crosshair,
  Layers3,
  Ruler,
  type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import DashboardShowcase from '../shared/DashboardShowcase';
import SectionContainer from '../shared/SectionContainer';
import SectionHeading from '../shared/SectionHeading';

const mapFeatures: { icon: LucideIcon; text: string }[] = [
  { icon: Layers3, text: 'نمایش لایه‌ای مناطق، بلوک‌ها و قطعات' },
  { icon: Crosshair, text: 'انتخاب محدوده و مشاهده جزئیات زمین' },
  { icon: Ruler, text: 'اندازه‌گیری مساحت و مرزهای اراضی' },
];

const GeospatialIntelligenceSection: FC = () => (
  <SectionContainer id="map" dir="rtl" className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
    <div className="order-2 lg:order-1">
      <DashboardShowcase />
    </div>
    <div className="order-1 lg:order-2">
      <SectionHeading
        eyebrow="سامانه اطلاعات مکانی"
        title="هر مرز، روی نقشه روشن است"
        description="نقشه تعاملی زمین‌نگار، مناطق، بلوک‌ها و قطعه‌ها را در یک نگاه کنار هم می‌آورد؛ با امکان مشاهده جزئیات و اندازه‌گیری دقیق."
      />
      <ul className="space-y-4 text-sm font-medium text-[#405448] sm:text-base">
        {mapFeatures.map(({ icon: Icon, text }) => (
          <li key={text} className="flex items-center gap-3">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#d9f2aa] text-emerald-800">
              <Check size={16} />
            </span>
            <span className="flex items-center gap-2">
              <Icon size={18} className="text-emerald-800" />
              {text}
            </span>
          </li>
        ))}
      </ul>
      <Link
        href="/dashboard/map"
        className="neu neu-depth-sm neu-interactive neu-surface-[#f5f3ed] neu-shadow-dark-[#d8d6cd] neu-shadow-light-white mt-8 inline-flex items-center gap-2 rounded-full px-5 py-3 font-bold text-emerald-900"
      >
        آشنایی با نقشه زمین‌نگار
        <ArrowLeft size={18} />
      </Link>
    </div>
  </SectionContainer>
);

export default GeospatialIntelligenceSection;
