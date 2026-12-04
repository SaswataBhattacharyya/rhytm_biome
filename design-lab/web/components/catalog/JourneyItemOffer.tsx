'use client';

import Link from 'next/link';
import { formatINR, type CartItemRef } from '@rb-lab/shared';
import { AddToCart, usePageIntent } from '../cart/AddToCart';

export function JourneyItemOffer({ item, price, href, returnTo }: {
  item: CartItemRef;
  price: number;
  href: string;
  returnTo: string;
}) {
  const [intent, clearIntent] = usePageIntent((saved) => saved.item.kind === item.kind && saved.item.subject_id === item.subject_id);

  const isKit = item.kind === 'test';
  return (
    // Relay 22: price above one aligned row of actions, pinned to the card foot.
    <div className="offer-foot">
      <strong className="offer-price">{formatINR(price)}</strong>
      <div className="market-actions">
        <Link href={href} className="btn btn-secondary">{isKit ? 'View kit' : 'View product'}</Link>
        <AddToCart item={item} label={isKit ? 'Add kit to cart' : 'Add product to cart'} returnTo={returnTo} intent={intent} clearIntent={clearIntent} />
      </div>
    </div>
  );
}
