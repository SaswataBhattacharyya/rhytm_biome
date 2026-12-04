/**
 * Server-side reads of the PUBLIC catalogue (Relay 15).
 *
 * Same shared adapter the browser uses (`selectCatalogSource`, default
 * scenario) — no second fetch path. Each read is wrapped in React `cache`, so
 * `generateMetadata`, the route check and the page share ONE request per
 * render. Any failure returns `undefined` and the page falls back to the
 * client read, exactly as before Relay 15; a definitive 404 is `null`.
 *
 * Only published public data is read (the public catalogue API returns 404
 * for unpublished records). Nothing private is touched.
 */
import { cache } from 'react';
import {
  createHttpCatalog,
  createHttpVisibility,
  isPreviewTestId,
  selectCatalogSource,
  type CatalogSource,
  type Product,
  type TestType,
} from '@rb-lab/shared';

/** The browser's default source, chosen from the same build variables (server reads time out after 3 s). */
export function serverCatalogSource(): CatalogSource {
  const source = process.env.NEXT_PUBLIC_RB_CATALOG_SOURCE;
  const apiBase = process.env.NEXT_PUBLIC_RB_API_BASE;
  if (source === 'api' && apiBase) {
    // The first HTML response must respect a newly hidden item as well.
    return createHttpCatalog({ apiBase, timeoutMs: 3000, fetch: (url, init) => fetch(url, { ...init, cache: 'no-store' }) });
  }
  return selectCatalogSource({ source, apiBase, defaultScenario: 'journeys' });
}

const settle = async <T,>(p: Promise<T>): Promise<T | undefined> => {
  try {
    return await p;
  } catch {
    return undefined;
  }
};

export const readTests = cache((): Promise<TestType[] | undefined> => settle(serverCatalogSource().listTests()));
export const readProducts = cache((): Promise<Product[] | undefined> => settle(serverCatalogSource().listProducts()));
export const readTest = cache((id: string): Promise<TestType | null | undefined> =>
  isPreviewTestId(id) ? Promise.resolve(null) : settle(serverCatalogSource().getTest(id)),
);
export const readProduct = cache((slug: string): Promise<Product | null | undefined> => settle(serverCatalogSource().getProduct(slug)));

/**
 * Published hidden keys for search snippets. Connected builds read the public
 * visibility route; when it can't be read the description counts as hidden,
 * so a hidden description never reaches a search snippet. The synthetic
 * fixture publishes both descriptions as shown.
 */
export const readHiddenDescriptions = cache(async (): Promise<{ test: boolean; product: boolean }> => {
  const apiBase = process.env.NEXT_PUBLIC_RB_API_BASE;
  if (process.env.NEXT_PUBLIC_RB_CATALOG_SOURCE !== 'api' || !apiBase) return { test: false, product: false };
  const v = await settle(createHttpVisibility({ apiBase, timeoutMs: 2000 }).public.read());
  if (!v) return { test: true, product: true };
  return { test: v.hidden['test.description'], product: v.hidden['product.description'] };
});
