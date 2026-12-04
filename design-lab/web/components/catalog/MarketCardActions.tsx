'use client';

/**
 * Marketplace card actions (Relay 22): a secondary Details link and a separate
 * primary Add to cart. Browsing never adds an item. Items that need a choice
 * first (several sizes) or cannot be bought show Details only, with the
 * existing reason text from the list.
 */
import Link from 'next/link';
import type { CartItemRef } from '@rb-lab/shared';
import { AddToCart, usePageIntent } from '../cart/AddToCart';

export function MarketCardActions({ title, href, item, returnTo, detailsLabel = 'Details' }: {
  /** Item name, so the Details link is distinct for screen readers. */
  title: string;
  href: string;
  /** null when the card cannot add directly (unavailable, or a size must be chosen). */
  item: CartItemRef | null;
  returnTo: string;
  detailsLabel?: string;
}) {
  const [intent, clearIntent] = usePageIntent((saved) => !!item && saved.item.kind === item.kind && saved.item.subject_id === item.subject_id);
  return (
    <div className="market-actions">
      <Link href={href} className={`btn ${item ? 'btn-secondary' : 'btn-primary'}`} aria-label={`${detailsLabel}: ${title}`}>
        {detailsLabel}
      </Link>
      {item ? <AddToCart item={item} label="Add to cart" returnTo={returnTo} intent={intent} clearIntent={clearIntent} /> : null}
    </div>
  );
}
