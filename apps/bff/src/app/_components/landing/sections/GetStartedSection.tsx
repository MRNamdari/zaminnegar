import type { FC } from 'react';
import { Leaf } from 'lucide-react';
import LandingCTA from '../shared/LandingCTA';
import SectionContainer from '../shared/SectionContainer';

const GetStartedSection: FC = () => (
  <SectionContainer id="get-started" dir="rtl" className="pb-14 pt-4">
    <div className="mb-6 flex items-center gap-3 text-[#507348]">
      <span className="neu neu-depth-sm neu-surface-[#e3efcf] neu-shadow-dark-[#cbd8b8] neu-shadow-light-white flex size-12 items-center justify-center rounded-2xl text-emerald-800">
        <Leaf size={24} />
      </span>
      <p className="font-semibold">از همین امروز، همراه زمین باشید</p>
    </div>
    <LandingCTA
      title="مدیریت هوشمندانه اراضی را آغاز کنید"
      description="با زمین‌نگار، اطلاعات زمین‌ها و پروژه‌های خود را در یک فضای منظم و قابل اعتماد دنبال کنید."
      href="/login"
      action="ورود به زمین‌نگار"
    />
  </SectionContainer>
);

export default GetStartedSection;
