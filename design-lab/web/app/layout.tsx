import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';
import { CartProvider } from '../components/cart/CartProvider';
import { DailySessionProvider } from '../components/DailySession';
import { PrefsProvider } from '../components/PrefsProvider';
import { VisibilityProvider } from '../components/publishing/VisibilityProvider';
import { NOINDEX, SITE_NAME, indexingAllowed } from '../lib/seo';
import { THEME_BOOT_SCRIPT } from '../lib/themeBoot';
import './globals.css';

// Supplied brand fonts (assets/fonts). Relay 15: served as WOFF2 — a lossless
// container conversion of the same TTF files (identical tables, glyphs and
// cmap; see fonts/README.md). The TTF originals and licences stay alongside.
const hanken = localFont({
  src: [{ path: './fonts/HankenGrotesk-Variable.woff2', weight: '100 900', style: 'normal' }],
  variable: '--font-ui',
  display: 'swap',
});

// Data face (prices, step numbers): not preloaded, so it no longer competes
// with the UI face, CSS and scripts on every page. It still loads wherever
// that text renders, with swap.
const plexMono = localFont({
  src: [
    { path: './fonts/IBMPlexMono-Regular.woff2', weight: '400', style: 'normal' },
    { path: './fonts/IBMPlexMono-Medium.woff2', weight: '500', style: 'normal' },
  ],
  variable: '--font-data',
  display: 'swap',
  preload: false,
});

// Defaults for every route. Indexing stays off unless lib/seo.ts prerequisites
// (approved public origin, explicit allow, connected catalogue) are all met;
// private segments set noindex regardless.
export const metadata: Metadata = {
  title: SITE_NAME,
  description: 'Rhythm Biome kits and daily check-ins help you understand your microbiome over time.',
  robots: indexingAllowed() ? { index: true, follow: true } : NOINDEX,
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F2E9E5' },
    { media: '(prefers-color-scheme: dark)', color: '#16282D' },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${hanken.variable} ${plexMono.variable}`} suppressHydrationWarning>
      <head>
        {/* Applies the saved/system theme before first paint (no flash). */}
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body>
        <PrefsProvider>
          {/* Relay 05: in-memory session for the synthetic daily pilot (no token persistence). */}
          <DailySessionProvider>
            {/* Relay 13: published catalogue visibility, refreshed while the page is open. */}
            <VisibilityProvider>
              {/* Relay 09: account-scoped sandbox cart (memory only). */}
              <CartProvider>{children}</CartProvider>
            </VisibilityProvider>
          </DailySessionProvider>
        </PrefsProvider>
      </body>
    </html>
  );
}
