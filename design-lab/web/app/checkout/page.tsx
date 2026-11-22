import type { Metadata } from 'next';
import { BackLink } from '../../components/BackLink';
import { CatalogShell } from '../../components/catalog/CatalogShell';
import { CheckoutView } from '../../components/cart/CheckoutView';

export const metadata: Metadata = { title: 'Delivery and price — Rhythm Biome' };

/** Relay 10 sandbox checkout review: delivery check and server quote. Stops before order and payment. */
export default function Page() {
  return (
    <CatalogShell>
      <BackLink href="/cart">Back to cart</BackLink>
      <CheckoutView />
    </CatalogShell>
  );
}
