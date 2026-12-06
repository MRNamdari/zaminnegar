import z from 'zod';
import { fa } from 'zod/locales';

z.config(fa());

import type { Metadata } from 'next';
import Script from 'next/script';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import { ToastProvider } from '@/app/_components/providers/ToastProvider';
import { GlobalScrollbarController } from '@/app/_components/providers/GlobalScrollbarController';
import { QueryProviders } from './_lib/QueryProviders';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: {
    template: '%s - زمین‌نگار',
    default: 'زمین‌نگار', // a default is required when creating a template
  },
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <QueryProviders>
      <html
        lang="fa"
        suppressHydrationWarning
        className={`"h-svh ${geistSans.variable} ${geistMono.variable} h-full antialiased `}
      >
        <head>
          <Script src='apply-prefered-color-scheme.js'></Script>
        </head>
        <body className="h-svh overflow-hidden bg-surface text-foreground">
          {children}
          <GlobalScrollbarController />
          <ToastProvider />
        </body>
      </html>
    </QueryProviders>
  );
}
