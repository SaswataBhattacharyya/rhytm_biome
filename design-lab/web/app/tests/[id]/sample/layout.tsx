import type { ReactNode } from 'react';
import { PRIVATE_METADATA } from '../../../../lib/seo';

/** Relay 15: never indexed (private or review-only route), whatever the site-wide indexing setting. */
export const metadata = PRIVATE_METADATA;

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
