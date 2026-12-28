import type { FC } from 'react';
import type { ReactNode } from 'react';
import CTAButton from './CTAButton';

interface LandingCTAProps {
  title: string;
  description: string;
  href: string;
  action: ReactNode;
}

const LandingCTA: FC<LandingCTAProps> = ({
  title,
  description,
  href,
  action,
}) => (
  <div className="neu neu-flat neu-surface-[#123b2b] relative isolate overflow-hidden rounded-4xl px-6 py-9 text-right sm:px-10 sm:py-12">
    <div className="absolute -left-10 -top-20 -z-10 size-64 rounded-full bg-emerald-700/40 blur-3xl" />
    <div className="absolute bottom-0 left-0 -z-10 h-full w-2/5 bg-linear-to-l from-transparent to-lime-400/10" />
    <div className="flex flex-col items-start justify-between gap-7 sm:flex-row sm:items-center">
      <div className="max-w-xl">
        <p className="text-2xl font-black leading-relaxed text-white sm:text-3xl">{title}</p>
        <p className="mt-2 text-sm leading-7 text-white/75 sm:text-base">{description}</p>
      </div>
      <CTAButton href={href} className="shrink-0">{action}</CTAButton>
    </div>
  </div>
);

export default LandingCTA;
