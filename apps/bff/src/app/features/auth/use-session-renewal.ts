'use client';

import { useEffect, useRef } from 'react';
import { useMutation } from '@tanstack/react-query';
import { api } from '@/app/_lib/api.client';

const RENEWAL_INTERVAL = 20 * 6 * 1000;
const RENEWAL_CHECK_INTERVAL = 6 * 1000;
const RECENT_ACTIVITY_WINDOW = 5 * 6 * 1000;

export function useSessionRenewal() {
  const lastRenewal = useRef(Date.now());
  const lastActivity = useRef(Date.now());
  const renewalPending = useRef(false);

  const { mutate } = useMutation({
    ...api.mutation('post', '/auth/session/renew').mutationOptions,
    onSuccess: () => {
      lastRenewal.current = Date.now();
    },
    onError: (error) => {
      console.error('Session renewal failed:', error);
    },
    onSettled: () => {
      renewalPending.current = false;
    },
  });

  useEffect(() => {
    const recordActivity = () => {
      if (document.visibilityState === 'visible')
        lastActivity.current = Date.now();
    };

    const renewIfDue = () => {
      const now = Date.now();
      const recentlyActive =
        now - lastActivity.current < RECENT_ACTIVITY_WINDOW;
      const renewalDue = now - lastRenewal.current >= RENEWAL_INTERVAL;

      if (
        document.visibilityState === 'visible' &&
        recentlyActive &&
        renewalDue &&
        !renewalPending.current
      ) {
        renewalPending.current = true;
        mutate({});
      }
    };

    const events = [
      'pointerdown',
      'keydown',
      'touchstart',
      'scroll',
      'focus',
    ] as const;

    events.forEach((event) => {
      window.addEventListener(event, recordActivity, { passive: true });
    });
    document.addEventListener('visibilitychange', recordActivity);

    const interval = window.setInterval(
      renewIfDue,
      RENEWAL_CHECK_INTERVAL,
    );

    return () => {
      events.forEach((event) => {
        window.removeEventListener(event, recordActivity);
      });
      document.removeEventListener('visibilitychange', recordActivity);
      window.clearInterval(interval);
    };
  }, [mutate]);
}
