'use client';

import { Map } from 'lucide-react';
import { easeInOut, motion } from 'motion/react';

interface AuthTransitionScreenProps {
  title: string;
  description: string;
  screenReaderText: string;
}

export default function AuthTransitionScreen({
  title,
  description,
  screenReaderText,
}: AuthTransitionScreenProps) {
  return (
    <div
      className="fixed inset-0 z-9999 flex items-center justify-center overflow-hidden bg-background px-5"
      dir="rtl"
      role="status"
      aria-live="polite"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-36 -top-40 size-112 rounded-full bg-action-primary/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-48 -left-32 size-120 rounded-full bg-action-primary/10 blur-3xl"
      />

      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: easeInOut }}
        className="relative w-full max-w-md overflow-hidden rounded-3xl border border-border bg-background/90 p-8 text-center shadow-2xl shadow-action-secondary/10 backdrop-blur-xl sm:p-10"
      >
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-1 bg-linear-to-l from-transparent via-action-primary to-transparent"
        />

        <div className="relative mx-auto mb-7 flex size-24 items-center justify-center">
          <motion.div
            aria-hidden="true"
            className="absolute inset-0 rounded-full border border-action-primary/30"
            animate={{ scale: [1, 1.12, 1], opacity: [0.7, 0.2, 0.7] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
          />
          <div className="flex size-16 items-center justify-center rounded-2xl bg-action-primary text-dark shadow-lg shadow-action-primary/25">
            <Map size={30} strokeWidth={1.8} />
          </div>
        </div>

        <p className="text-xs font-semibold tracking-[0.2em] text-text/45">
          زمین‌نگار
        </p>
        <h2 className="mt-3 text-xl font-bold text-foreground sm:text-2xl">
          {title}
        </h2>
        <p className="mt-2 text-sm leading-7 text-text/60">{description}</p>

        <div
          aria-hidden="true"
          className="mt-8 h-1.5 overflow-hidden rounded-full bg-surface-muted"
        >
          <motion.div
            className="h-full w-1/3 rounded-full bg-action-primary"
            animate={{ x: ['100%', '-300%'] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
          />
        </div>
        <span className="sr-only">{screenReaderText}</span>
      </motion.div>
    </div>
  );
}
