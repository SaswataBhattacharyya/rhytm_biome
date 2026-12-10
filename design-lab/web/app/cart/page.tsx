import type { Metadata } from 'next';
import Link from 'next/link';
import { CatalogShell } from '../../components/catalog/CatalogShell';
import { CheckoutView } from '../../components/cart/CheckoutView';

export const metadata: Metadata = { title: 'Your cart — Rhythm Biome' };

/** Cart and checkout on one page: delivery address, items, code, total and Pay. */
export default function Page() {
  return (
    <CatalogShell>
      <Link href="/tests" className="catalog-back">Continue shopping</Link>
      <CheckoutView />
    </CatalogShell>
  );
}
