import type { FC } from 'react';
import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  value: string;
  label: string;
  icon: LucideIcon;
}

const StatCard: FC<StatCardProps> = ({ value, label, icon: Icon }) => (
  <div data-landing-card="" className="flex items-center gap-3 px-4 py-3 text-right">
    <span className="neu neu-depth-xs neu-surface-[#e8f3d8] neu-shadow-dark-[#cad8b7] neu-shadow-light-white flex size-11 shrink-0 items-center justify-center rounded-2xl text-emerald-800">
      <Icon size={22} strokeWidth={1.8} />
    </span>
    <div>
      <p className="text-2xl font-black leading-none text-[#183d2d]">{value}</p>
      <p className="mt-2 text-xs font-medium text-[#66756b] sm:text-sm">{label}</p>
    </div>
  </div>
);

export default StatCard;
