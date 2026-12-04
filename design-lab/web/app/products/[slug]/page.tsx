import { journeyOrigin } from '@rb-lab/shared';
import type { Metadata } from 'next';
import { CatalogShell } from '../../../components/catalog/CatalogShell';
import { ProductDetail } from '../../../components/catalog/ProductDetail';
import { checkConnectedCatalogueRoute } from '../../../lib/catalogueRoute';
import { productMetadata } from '../../../lib/seo';
import { readHiddenDescriptions, readProduct } from '../../../lib/serverCatalogue';

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ catalog?: string | string[]; from?: string | string[]; journey?: string | string[]; option?: string | string[] }> };

/** Title and snippet from the published record; a missing or unpublished product is noindex (Relay 15). */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [product, hidden] = await Promise.all([readProduct(slug), readHiddenDescriptions()]);
  return productMetadata({ slug, product, descriptionHidden: hidden.product });
}

export default async function Page({ params, searchParams }: Props) {
  const [{ slug }, { catalog, from, journey, option }] = await Promise.all([params, searchParams]);
  // readProduct is request-cached, so metadata and this check share one API read.
  await checkConnectedCatalogueRoute(catalog, () => readProduct(slug));
  // Server-render the published record when it was read (same cached read); otherwise the client loads it.
  // A review scenario (?catalog=) always loads client-side.
  const initial = catalog ? undefined : await readProduct(slug);
  return (
    <CatalogShell>
      <ProductDetail slug={slug} initial={initial} origin={journeyOrigin(journey, option, from)} marketplaceSource={from === 'marketplace' || from === 'marketplace-products' ? from : undefined} />
    </CatalogShell>
  );
}
