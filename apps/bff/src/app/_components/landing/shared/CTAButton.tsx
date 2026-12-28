import Link from 'next/link';
import type { FC, ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';

interface CTAButtonProps {
  href: string;
  children: ReactNode;
  className?: string;
}

const CTAButton: FC<CTAButtonProps> = ({
  href,
  children,
  className = '',
}) => (
  <Link
    href={href}
    className={`neu neu-raised neu-depth-sm neu-interactive neu-surface-action-primary neu-shadow-dark-[#84a532] neu-shadow-light-[#e2ff9f00] inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 font-bold text-[#173b29] ${className}`}
  >
    {children}
    <ArrowLeft size={18} />
  </Link>
);

export default CTAButton;
