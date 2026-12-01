import type { MetadataRoute } from 'next';
import { approvedOrigin, indexingAllowed } from '../lib/seo';
import { readProducts, readTests } from '../lib/serverCatalogue';

/**
 * sitemap.xml (Relay 15). Empty unless every production prerequisite is met.
 * Then: Home, Tests, Products and each PUBLISHED test and product from the
 * public catalogue API. Preview-only storefront tests and unpublished records
 * are never listed (the public API returns only published records).
 */
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!indexingAllowed()) return [];
  const origin = approvedOrigin(process.env.RB_PUBLIC_ORIGIN)!;
  const [tests, products] = await Promise.all([readTests(), readProducts()]);
  return [
    { url: `${origin}/`, changeFrequency: 'weekly', priority: 1 },
    { url: `${origin}/tests`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${origin}/products`, changeFrequency: 'weekly', priority: 0.8 },
    ...(tests ?? []).map((t) => ({ url: `${origin}/tests/${encodeURIComponent(t.id)}`, changeFrequency: 'weekly' as const, priority: 0.8 })),
    ...(products ?? []).map((p) => ({ url: `${origin}/products/${encodeURIComponent(p.slug)}`, changeFrequency: 'weekly' as const, priority: 0.6 })),
  ];
}
