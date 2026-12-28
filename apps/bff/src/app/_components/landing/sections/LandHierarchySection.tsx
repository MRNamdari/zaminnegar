import type { FC } from 'react';
import Image from 'next/image';
import FarmlandIsland from '../../../../../public/Glowing Farmland Island with Location Pin-1.png';
import SectionContainer from '../shared/SectionContainer';
import SectionHeading from '../shared/SectionHeading';
import WorkflowDiagram from '../shared/WorkflowDiagram';

const LandHierarchySection: FC = () => (
  <SectionContainer id="solutions" dir="rtl" className="grid items-center gap-10 lg:grid-cols-2">
    <div>
      <SectionHeading
        eyebrow="ساختار شفاف اراضی"
        title="از منطقه تا قطعه؛ پیوسته و دقیق"
        description="ارتباط میان محدوده‌ها را حفظ کنید و در هر سطح، اطلاعات موردنیاز را در دسترس داشته باشید."
      />
      <WorkflowDiagram
        steps={[
          {
            title: 'منطقه',
            description: 'مرز و اطلاعات کلی محدوده‌های اصلی را ثبت کنید.',
          },
          {
            title: 'بلوک',
            description: 'بلوک‌های هر منطقه را با جزئیات سازمان‌دهی کنید.',
          },
          {
            title: 'قطعه',
            description: 'قطعات، مساحت و مالکیت را به ساختار متصل کنید.',
          },
        ]}
      />
    </div>
    <div className="relative mx-auto w-full max-w-xl">
      <div className="absolute inset-x-8 bottom-4 h-20 rounded-full bg-emerald-900/10 blur-2xl" />
      <Image
        src={FarmlandIsland}
        alt="نمایی سه‌بعدی از زمین کشاورزی و مرز یک قطعه"
        width={1125}
        height={780}
        sizes="(max-width: 1024px) 90vw, 44vw"
        className="relative h-auto w-full drop-shadow-[0_24px_22px_rgba(36,66,37,0.16)]"
      />
    </div>
  </SectionContainer>
);

export default LandHierarchySection;
