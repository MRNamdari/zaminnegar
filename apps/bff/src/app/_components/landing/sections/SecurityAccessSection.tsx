import type { FC } from 'react';
import { Check, Fingerprint, KeyRound, ShieldCheck, UserRoundCog } from 'lucide-react';
import FeatureGrid from '../shared/FeatureGrid';
import SectionContainer from '../shared/SectionContainer';
import SectionHeading from '../shared/SectionHeading';

const SecurityAccessSection: FC = () => (
  <SectionContainer
    id="security"
    dir="rtl"
    className="neu neu-flat neu-surface-[#123b2b] rounded-[2.5rem] text-white"
  >
    <div className="grid items-center gap-10 lg:grid-cols-[0.8fr_1.2fr]">
      <div>
        <SectionHeading
          eyebrow="امنیت و دسترسی"
          title="اطلاعات مهم، در دست افراد درست"
          description="با نقش‌ها و سطح دسترسی متناسب با مسئولیت هر عضو، فضای کاری امن‌تر و منظم‌تری بسازید."
          light
        />
        <ul className="space-y-3 text-sm text-white/80">
          {['تعریف نقش‌های متناسب با تیم', 'مدیریت دسترسی به منابع', 'حفظ یکپارچگی اطلاعات'].map((item) => (
            <li key={item} className="flex items-center gap-2"><Check size={16} className="text-lime-300" />{item}</li>
          ))}
        </ul>
      </div>
      <FeatureGrid
        items={[
          {
            icon: UserRoundCog,
            title: 'نقش‌های سازمانی',
            description: 'تعریف مسئولیت روشن برای اعضای هر پروژه.',
          },
          {
            icon: KeyRound,
            title: 'دسترسی کنترل‌شده',
            description: 'مدیریت دسترسی متناسب با نیازهای کاری.',
          },
          {
            icon: Fingerprint,
            title: 'سوابق امن',
            description: 'نگهداری منظم اطلاعات و تغییرات پرونده‌ها.',
          },
          {
            icon: ShieldCheck,
            title: 'اعتماد در همکاری',
            description: 'همکاری تیمی با دید روشن نسبت به داده‌ها.',
          },
        ]}
        columns={2}
        variant="flat"
      />
    </div>
  </SectionContainer>
);

export default SecurityAccessSection;
