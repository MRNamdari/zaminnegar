import { stagger, Variants } from 'motion/react';

export const containerVariants: Variants = {
  visible: {
    transition: {
      delayChildren: stagger(0.12),
    },
  },
  exit: {
    transition: {
      delayChildren: stagger(0.12),
    },
  },
};
export const itemVariants: Variants = {
  visible: {
    scale: [0.95, 1],
    opacity: [0, 1],
    transition: {
      type: 'spring',
      damping: 20,
      stiffness: 300,
      duration: 0.3,
    },
  },
  exit:{
    scale: 0.95,
    opacity: 0,
  }
};

export const landingContainerVariants = {
  hidden: {},
  visible: {
    transition: {
      delayChildren: stagger(0.12),
    },
  },
} satisfies Variants;

export const landingItemVariants = {
  hidden: {
    scale: 0.95,
    opacity: 0,
  },
  visible: {
    scale: 1,
    opacity: 1,
    transition: {
      type: 'spring',
      damping: 20,
      stiffness: 300,
      duration: 0.3,
    },
  },
} satisfies Variants;

