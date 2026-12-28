'use client';

import { useEffect, useLayoutEffect } from 'react';
import { useAnimate, useInView } from 'motion/react';
import {
  landingContainerVariants,
  landingItemVariants,
} from '../../animation-variants';

export default function useLandingSectionReveal<T extends HTMLElement>() {
  const [scope, animate] = useAnimate<T>();
  const isInView = useInView(scope, { once: true, amount: 0.8 });

  useLayoutEffect(() => {
    animate(
      ':scope > *, [data-landing-card]',
      landingItemVariants.hidden,
      { duration: 0 },
    );
  }, [animate]);

  useEffect(() => {
    if (!isInView) return;

    animate(
      ':scope > *, [data-landing-card]',
      landingItemVariants.visible,
      {
        delay: landingContainerVariants.visible.transition.delayChildren,
      },
    );
  }, [animate, isInView]);

  return scope;
}
