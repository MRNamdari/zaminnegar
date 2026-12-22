'use client';

import { Map } from 'lucide-react';
import { easeInOut, motion } from 'motion/react';
import { useContext, createContext, useState } from 'react';

interface AuthTransitionScreenProps {
  title: string;
  description: string;
  screenReaderText: string;
}

export const TransitionScreenContext = createContext({ visible: false });

export function TransitionScreenProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <TransitionScreenContext.Provider
      value={{
        get visible() {
          return visible;
        },
        set visible(value: boolean) {
          setVisible(value);
        },
      }}
    >
      {children}
    </TransitionScreenContext.Provider>
  );
}

export default function AuthTransitionScreen({
  title,
  description,
  screenReaderText,
}: AuthTransitionScreenProps) {
  const context = useContext(TransitionScreenContext);
  return (
    context.visible && (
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
          className="relative w-full max-w-md overflow-hidden rounded-3xl bg-background/90 p-8 text-center backdrop-blur-xl sm:p-10"
        >
          <div className="relative mx-auto mb-7 flex size-16 items-center justify-center">
            <motion.div
              aria-hidden="true"
              className="absolute inset-0 rounded-full border border-action-primary/30"
              initial={{ scale: 1, opacity: 1 }}
              animate={{ scale: [1, 1.8], opacity: [1, 0] }}
              transition={{ duration: 1.5, repeat: Infinity }}
            />
            <motion.div
              aria-hidden="true"
              className="absolute inset-0 rounded-full border border-action-primary/30"
              initial={{ scale: 1, opacity: 1 }}
              animate={{ scale: [1, 1.8], opacity: [1, 0] }}
              transition={{
                duration: 1.5,
                delay: 0.5,
                repeat: Infinity,
              }}
            />
            <motion.div
              aria-hidden="true"
              className="absolute inset-0 rounded-full border border-action-primary/30"
              initial={{ scale: 1, opacity: 1 }}
              animate={{ scale: [1, 1.8], opacity: [1, 0] }}
              transition={{
                duration: 1.5,
                delay: 1,
                repeat: Infinity,
              }}
            />
            <div className="flex size-16 items-center justify-center rounded-2xl bg-action-primary text-dark shadow-lg shadow-action-primary/25">
              <Map size={30} strokeWidth={1.8} />
            </div>
          </div>
          <h2 className="mt-3 text-xl font-bold text-foreground sm:text-2xl">
            {title}
          </h2>
          <p className="mt-2 text-sm leading-7 text-text/60">{description}</p>

          <div
            aria-hidden="true"
            className="mt-8 h-1.5 w-1/2 mx-auto overflow-hidden rounded-full bg-surface-muted"
          >
            <motion.div
              className="h-full w-1/3 rounded-full bg-action-primary"
              animate={{ x: ['100%', '-300%'] }}
              transition={{
                duration: 1.6,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            />
          </div>
          <span className="sr-only">{screenReaderText}</span>
        </motion.div>
      </div>
    )
  );
}
