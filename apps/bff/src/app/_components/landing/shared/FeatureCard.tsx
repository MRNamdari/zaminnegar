import type { FC } from 'react';
import type { LucideIcon } from 'lucide-react';

export interface FeatureCardData {
  icon: LucideIcon;
  title: string;
  description: string;
}

interface FeatureCardProps extends FeatureCardData {
  flat?: boolean;
}

const FeatureCard: FC<FeatureCardProps> = ({
  icon: Icon,
  title,
  description,
  flat = false,
}) => (
  <article data-landing-card="" className={`${flat ? 'neu neu-flat' : 'neu neu-depth-xs neu-interactive neu-shadow-dark-[#d8d6cd] neu-shadow-light-white'} neu-surface-[#f5f3ed] rounded-2xl p-6 text-right`}>
    <div className={`${flat ? 'neu neu-flat' : 'neu neu-depth-sm neu-shadow-dark-[#cad8b7] neu-shadow-light-white'} neu-surface-[#e8f3d8] mb-5 flex size-12 items-center justify-center rounded-xl text-emerald-800`}>
      <Icon size={23} strokeWidth={1.8} />
    </div>
    <h3 className="text-lg font-extrabold text-[#183d2d]">{title}</h3>
    <p className="mt-2 text-sm leading-7 text-[#647267]">{description}</p>
  </article>
);

export default FeatureCard;
