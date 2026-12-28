import type { FC } from 'react';

interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: 'right' | 'center';
  light?: boolean;
}

const SectionHeading: FC<SectionHeadingProps> = ({
  eyebrow,
  title,
  description,
  align = 'right',
  light = false,
}) => (
  <header
    className={`mb-10 max-w-2xl ${align === 'center' ? 'mx-auto text-center' : 'text-right'}`}
  >
    {eyebrow && (
      <p
        className={`mb-3 text-sm font-bold tracking-wide ${light ? 'text-lime-300' : 'text-emerald-700'}`}
      >
        {eyebrow}
      </p>
    )}
    <h2
      className={`text-3xl font-black leading-tight sm:text-4xl ${light ? 'text-white' : 'text-[#143b2b]'}`}
    >
      {title}
    </h2>
    {description && (
      <p
        className={`mt-4 text-base leading-8 sm:text-lg ${light ? 'text-white/75' : 'text-[#53665a]'}`}
      >
        {description}
      </p>
    )}
  </header>
);

export default SectionHeading;
