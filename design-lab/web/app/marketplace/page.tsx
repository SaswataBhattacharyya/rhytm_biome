import Link from 'next/link';
import { BackLink } from '../../components/BackLink';
import { CatalogShell } from '../../components/catalog/CatalogShell';
import { MarketplaceCombos } from '../../components/catalog/MarketplaceCombos';
import { ProductsList } from '../../components/catalog/ProductsList';
import { TestsList } from '../../components/catalog/TestsList';
import { StorefrontReveal } from '../../components/StorefrontReveal';
import { PRIVATE_METADATA } from '../../lib/seo';
import { readProducts, readTests } from '../../lib/serverCatalogue';

export const metadata = { ...PRIVATE_METADATA, title: 'Marketplace' };

const filters = [
  { label: 'All', value: '', href: '/marketplace' },
  { label: 'Kits', value: 'kits', href: '/marketplace?category=kits' },
  { label: 'Products', value: 'products', href: '/marketplace?category=products' },
  { label: 'Combos', value: 'combos', href: '/marketplace?category=combos' },
] as const;

export default async function Page({ searchParams }: { searchParams: Promise<{ category?: string | string[] }> }) {
  const { category } = await searchParams;
  const selected = filters.find(({ value }) => value === category) ?? filters[0];
  const [tests, products] = await Promise.all([
    selected.value !== 'products' ? readTests() : undefined,
    selected.value !== 'kits' ? readProducts() : undefined,
  ]);
  return (
    <CatalogShell>
      <BackLink href="/">Back to home</BackLink>
      <h1>Marketplace</h1>
      <nav className="journey-actions market-filters" aria-label="Marketplace filters">
        {filters.map(({ label, href, value }) => (
          <Link key={label} href={href} className={`btn ${selected.value === value ? 'btn-primary' : 'btn-secondary'}`} aria-current={selected.value === value ? 'page' : undefined}>
            {label}
          </Link>
        ))}
      </nav>
      {(selected.value === '' || selected.value === 'kits') && <TestsList marketplace initial={tests} marketplaceFilter={selected.value === 'kits' ? 'kits' : undefined} />}
      {(selected.value === '' || selected.value === 'products') && <ProductsList marketplace initial={products} marketplaceFilter={selected.value === 'products' ? 'products' : undefined} />}
      {(selected.value === '' || selected.value === 'combos') && <MarketplaceCombos tests={tests} products={products} />}
      <StorefrontReveal resultsKey={selected.value} />
    </CatalogShell>
  );
}
