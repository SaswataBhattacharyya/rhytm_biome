import type { Metadata } from 'next';
import Link from 'next/link';
import { CatalogShell } from '../../components/catalog/CatalogShell';
import { CartView } from '../../components/cart/CartView';

export const metadata: Metadata = { title: 'Cart — Rhythm Biome' };

export default function Page() {
  return (
    <CatalogShell>
      <Link href="/tests" className="catalog-back">Continue shopping</Link>
      <CartView />
    </CatalogShell>
  );
}
