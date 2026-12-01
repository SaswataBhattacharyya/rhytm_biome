/**
 * Search metadata helper (Relay 15, plan 27 "Search and answer discovery").
 *
 * Indexing is OFF unless every production prerequisite is met:
 *   RB_PUBLIC_ORIGIN       approved public origin: https, no path/query, not a
 *                          local, test or example host (server-only variable)
 *   RB_SEARCH_INDEXING     exactly "allow" (an explicit owner decision)
 *   NEXT_PUBLIC_RB_CATALOG_SOURCE=api with NEXT_PUBLIC_RB_API_BASE
 *                          (the synthetic fixture catalogue is never indexable)
 * Otherwise every page is `noindex, nofollow`, no canonical is emitted,
 * robots.txt disallows everything and the sitemap is empty. That keeps this
 * synthetic build out of search whatever a page asks for.
 *
 * Private routes (account, orders, cart, checkout, sign-in, admin, review
 * stubs) are always noindex via PRIVATE_METADATA, even when indexing is on.
 * Missing, unpublished and preview-only records never get indexable metadata.
 */
import type { Metadata } from 'next';
import type { Product, TestType } from '@rb-lab/shared';
import { formatINR, fromPrice } from '@rb-lab/shared';

export const SITE_NAME = 'Rhythm Biome';

export interface SeoEnv {
  publicOrigin?: string;
  indexing?: string;
  catalogSource?: string;
  apiBase?: string;
}

export function seoEnv(): SeoEnv {
  return {
    publicOrigin: process.env.RB_PUBLIC_ORIGIN,
    indexing: process.env.RB_SEARCH_INDEXING,
    catalogSource: process.env.NEXT_PUBLIC_RB_CATALOG_SOURCE,
    apiBase: process.env.NEXT_PUBLIC_RB_API_BASE,
  };
}

const BLOCKED_HOST = /(^localhost$)|(^127\.)|(^0\.0\.0\.0$)|(^\[?::1\]?$)|(\.local$)|(\.test$)|(\.example$)|(^example\.(com|org|net)$)|(\.invalid$)|(\.localhost$)/i;

/** The approved origin, normalised, or null when unusable. */
export function approvedOrigin(raw: string | undefined): string | null {
  if (!raw) return null;
  try {
    const u = new URL(raw);
    if (u.protocol !== 'https:' || u.username || u.password || u.search || u.hash || (u.pathname && u.pathname !== '/')) return null;
    if (BLOCKED_HOST.test(u.hostname)) return null;
    return u.origin;
  } catch {
    return null;
  }
}

export function indexingAllowed(env: SeoEnv = seoEnv()): boolean {
  return env.indexing === 'allow' && approvedOrigin(env.publicOrigin) !== null && env.catalogSource === 'api' && !!env.apiBase;
}

export const NOINDEX: NonNullable<Metadata['robots']> = { index: false, follow: false };

/** Always-private routes. */
export const PRIVATE_METADATA: Metadata = { robots: NOINDEX };

/** Trim to a search-snippet length on a word boundary. */
export function snippet(text: string, max = 155): string {
  const t = text.replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  const at = cut.lastIndexOf(' ');
  return `${(at > 60 ? cut.slice(0, at) : cut).replace(/[\s,;:.–—-]+$/, '')}…`;
}

/** Metadata for a public page; indexable only when the prerequisites hold. */
export function publicPage(p: { title: string; description: string; path: string }, env: SeoEnv = seoEnv()): Metadata {
  const allowed = indexingAllowed(env);
  const origin = allowed ? approvedOrigin(env.publicOrigin) : null;
  const description = snippet(p.description);
  return {
    title: p.title,
    description,
    robots: allowed ? { index: true, follow: true } : NOINDEX,
    alternates: origin ? { canonical: origin + p.path } : undefined,
    openGraph: { title: p.title, description, siteName: SITE_NAME, type: 'website', ...(origin ? { url: origin + p.path } : {}) },
  };
}

/** Not-indexable metadata for a missing, unpublished or preview record. */
function unavailable(title: string, description: string): Metadata {
  return { title, description, robots: NOINDEX };
}

/**
 * Test detail. `descriptionHidden` = the published section visibility hides
 * the test description (or it couldn't be confirmed); the snippet then uses
 * only facts the page always shows (name, price), never the hidden text.
 */
export function testMetadata(
  input: { id: string; test: TestType | null | undefined; preview: boolean; descriptionHidden: boolean },
  env: SeoEnv = seoEnv(),
): Metadata {
  if (input.preview) return unavailable(`Test preview — ${SITE_NAME}`, 'Preview of a test that isn’t on sale yet.');
  const t = input.test;
  if (!t) return unavailable(`Test not available — ${SITE_NAME}`, 'This test isn’t available.');
  const price = t.kit_available !== false && Number.isFinite(t.price_paise) ? `, ${formatINR(t.price_paise)}` : '';
  const description =
    !input.descriptionHidden && t.description.trim()
      ? t.description
      : t.kit_available === false
        ? `${t.title}: see how this at-home microbiome test works. The kit is currently unavailable to order.`
        : `${t.title}: at-home microbiome test kit${price}. See how the test works and what the kit includes.`;
  return publicPage({ title: `${t.title} — ${SITE_NAME}`, description, path: `/tests/${encodeURIComponent(t.id)}` }, env);
}

/** Product detail; same rule for a hidden description. */
export function productMetadata(input: { slug: string; product: Product | null | undefined; descriptionHidden: boolean }, env: SeoEnv = seoEnv()): Metadata {
  const p = input.product;
  if (!p) return unavailable(`Product not available — ${SITE_NAME}`, 'This product isn’t available.');
  const fp = fromPrice(p);
  const price = fp ? `${fp.several ? ', from ' : ', '}${formatINR(fp.paise)}` : '';
  const description =
    !input.descriptionHidden && p.description.trim()
      ? p.description
      : `${p.title}${price}. Sizes, availability and price on one page.`;
  return publicPage({ title: `${p.title} — ${SITE_NAME}`, description, path: `/products/${encodeURIComponent(p.slug)}` }, env);
}

/** Static public pages. Copy matches what each page shows. */
export const PAGE_COPY = {
  home: {
    title: `${SITE_NAME} — microbiome tests and daily check-ins`,
    description: 'Rhythm Biome kits and daily check-ins help you understand your microbiome over time. Book a kit, or see how testing works.',
    path: '/',
  },
  tests: {
    title: `Microbiome tests — ${SITE_NAME}`,
    description: 'Compare Rhythm Biome microbiome tests. Each test has its own page with how it works and the kit it uses.',
    path: '/tests',
  },
  products: {
    title: `Products — ${SITE_NAME}`,
    description: 'Accessories and supplies sold separately from tests. Each product has its own page with sizes and prices.',
    path: '/products',
  },
} as const;

/** Paths that robots.txt disallows when indexing is on (also noindex per page). */
export const PRIVATE_PATHS = ['/account', '/orders', '/cart', '/checkout', '/sign-in', '/admin', '/rate-us', '/experts'];
