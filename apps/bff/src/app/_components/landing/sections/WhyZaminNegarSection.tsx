import type { FC } from 'react';
import Image from 'next/image';
import { BadgeCheck, Cpu, Headset, Gem } from 'lucide-react';
import GardenPortal from '../../../../../public/Ornate Persian Garden Portal.png';
import FeatureGrid from '../shared/FeatureGrid';
import SectionContainer from '../shared/SectionContainer';
import SectionHeading from '../shared/SectionHeading';

const WhyZaminNegarSection: FC = () => (
  <SectionContainer id="about" dir="rtl" className="grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr]">
    <div className="order-2 lg:order-1">
      <div className="relative mx-auto max-w-xl">
        <Image
          src={GardenPortal}
          alt="طاق ایرانی با کاشی‌کاری سنتی و باغ سبز"
          width={1150}
          height={730}
          sizes="(max-width: 1024px) 90vw, 44vw"
          className="h-auto w-full drop-shadow-[0_26px_28px_rgba(32,59,39,0.16)]"
        />
      </div>
    </div>
    <div className="order-1 lg:order-2">
      <SectionHeading
        eyebrow="چرا زمین‌نگار؟"
        title="فناوری، برای شناخت بهتر زمین"
        description="ترکیبی از داده‌های مکانی، ابزارهای کاربردی و تجربه‌ای ساده برای مدیریت هوشمند اراضی کشاورزی."
      />
      <FeatureGrid
        items={[
          {
            icon: Cpu,
            title: 'فناوری پیشرفته',
            description: 'ابزارهای مکانی برای مدیریت دقیق‌تر.',
          },
          {
            icon: Headset,
            title: 'پشتیبانی همراه',
            description: 'همراهی برای استفاده بهتر از سامانه.',
          },
          {
            icon: Gem,
            title: 'دقت و اعتبار',
            description: 'اطلاعاتی روشن برای تصمیم‌های مطمئن.',
          },
          {
            icon: BadgeCheck,
            title: 'تجربه یکپارچه',
            description: 'نقشه، مالکیت و پرونده در یک فضا.',
          },
        ]}
        columns={2}
      />
    </div>
  </SectionContainer>
);

export default WhyZaminNegarSection;
