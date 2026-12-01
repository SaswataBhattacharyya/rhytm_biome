import { BackLink } from '../../components/BackLink';
import { CatalogShell } from '../../components/catalog/CatalogShell';
import { ProductsList } from '../../components/catalog/ProductsList';
import { PAGE_COPY, publicPage } from '../../lib/seo';
import { readProducts } from '../../lib/serverCatalogue';

export const metadata = publicPage(PAGE_COPY.products);

/** Cache the fixture. Connected reads use the current public catalogue. */
export const revalidate = 300;

export default async function Page() {
  // Same public source as the browser. On failure the list loads client-side as before.
  const products = await readProducts();
  return (
    <CatalogShell>
      <BackLink href="/">Back to home</BackLink>
      <ProductsList initial={products} />
    </CatalogShell>
  );
}
