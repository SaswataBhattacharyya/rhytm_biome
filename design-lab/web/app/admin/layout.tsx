import type { Metadata } from 'next';
import type { ReactNode } from 'react';

/**
 * Admin Hub (Relay 13). Staff-only pages: never indexed, never linked from
 * customer navigation. Access is decided per page by the protected API read;
 * this layout grants nothing.
 */
export const metadata: Metadata = {
  title: 'Admin Hub — Rhythm Biome',
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return children;
}
