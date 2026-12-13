import z from 'zod';
import { fa } from 'zod/locales';

z.config(fa());

import type { Metadata } from 'next';
import Script from 'next/script';
import LocalFont from 'next/font/local'
import './globals.css';
import { ToastProvider } from '@/app/_components/providers/ToastProvider';
import { GlobalScrollbarController } from '@/app/_components/providers/GlobalScrollbarController';
import { QueryProviders } from './_lib/QueryProviders';
import { NuqsAdapter } from 'nuqs/adapters/next/app';

const yekanX = LocalFont({
  src: '../../public/fonts/IRANYekanXVF.woff',
  variable: '--font-yekanx',
});

export const metadata: Metadata = {
  title: {
    template: '%s | زمین‌نگار',
    default: 'زمین‌نگار', // a default is required when creating a template
  },
  icons: {icon: '/favicon.svg'}
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <QueryProviders>
      <html
        lang="fa"
        suppressHydrationWarning
        className={`"h-svh ${yekanX.variable} h-full antialiased `}
      >
        <head>
          <Script src='/apply-prefered-color-scheme.js'></Script>
        </head>
        <body className="h-svh overflow-hidden bg-surface text-foreground">
          <NuqsAdapter>{children}</NuqsAdapter>
          <GlobalScrollbarController />
          <ToastProvider />
        </body>
      </html>
    </QueryProviders>
  );
}
