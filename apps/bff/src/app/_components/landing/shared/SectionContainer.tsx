'use client';

import type { FC, HTMLAttributes } from 'react';
import useLandingSectionReveal from './useLandingSectionReveal';

const SectionContainer: FC<HTMLAttributes<HTMLElement>> = ({
  className = '',
  ...props
}) => {
  const ref = useLandingSectionReveal<HTMLElement>();

  return (
    <section
      ref={ref}
      className={`relative snap-start lg:snap-center mx-auto w-full max-w-7xl px-5 py-16 sm:px-8 lg:px-12 lg:py-24 ${className}`}
      {...props}
    />
  );
};

export default SectionContainer;
