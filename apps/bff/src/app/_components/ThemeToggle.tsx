'use client';

import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

type Theme = 'light' | 'dark';

interface ThemeToggleProps {
  className?: string;
  showLabel?: boolean;
}

const THEME_PREFERENCE_KEY = 'theme-preference';
const THEME_EVENT = 'app-theme-change';

function getCurrentTheme(): Theme {
  return document.documentElement.getAttribute('data-theme') === 'dark'
    ? 'dark'
    : 'light';
}

function applyTheme(theme: Theme, persist = true) {
  document.documentElement.setAttribute('data-theme', theme);

  if (persist) {
    localStorage.setItem(THEME_PREFERENCE_KEY, theme);
  }

  window.dispatchEvent(new Event(THEME_EVENT));
}

export default function ThemeToggle({
  className = '',
  showLabel = false,
}: ThemeToggleProps) {
  const [theme, setTheme] = useState<Theme | null>(null);

  useEffect(() => {
    const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
    const savedTheme = localStorage.getItem(THEME_PREFERENCE_KEY);

    const initialTheme: Theme =
      savedTheme === 'dark' || savedTheme === 'light'
        ? savedTheme
        : systemTheme.matches
          ? 'dark'
          : 'light';

    applyTheme(initialTheme, false);
    setTheme(initialTheme);

    const syncTheme = () => {
      setTheme(getCurrentTheme());
    };
    const syncSystemTheme = (event: MediaQueryListEvent) => {
      const currentSavedTheme = localStorage.getItem(THEME_PREFERENCE_KEY);
      if (currentSavedTheme === 'dark' || currentSavedTheme === 'light') {
        return;
      }

      const nextTheme = event.matches ? 'dark' : 'light';
      applyTheme(nextTheme, false);
      setTheme(nextTheme);
    };

    window.addEventListener(THEME_EVENT, syncTheme);
    systemTheme.addEventListener('change', syncSystemTheme);

    return () => {
      window.removeEventListener(THEME_EVENT, syncTheme);
      systemTheme.removeEventListener('change', syncSystemTheme);
    };
  }, []);

  const toggleTheme = () => {
    const currentTheme = getCurrentTheme();
    const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';

    applyTheme(nextTheme);
    setTheme(nextTheme);
  };

  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      disabled={theme === null}
      aria-label={isDark ? 'فعال‌سازی حالت روشن' : 'فعال‌سازی حالت تاریک'}
      aria-pressed={isDark}
      title={isDark ? 'حالت روشن' : 'حالت تاریک'}
      className={`p-4 rounded-full
    text-text
    font-medium
    transition duration-300
    cursor-pointer
    disabled:bg-action-primary/50
    disabled:cursor-not-allowed
    inline-flex items-center justify-center gap-2
    neu neu-depth-xs neu-surface-surface neu-interactive
    ${className}
  `}
    >
      {isDark ? (
        <Sun size={20} strokeWidth={1.8} />
      ) : (
        <Moon size={20} strokeWidth={1.8} />
      )}

      {showLabel && (
        <span className="text-sm font-medium hidden sm:block">
          {isDark ? 'حالت روشن' : 'حالت تاریک'}
        </span>
      )}
    </button>
  );
}
