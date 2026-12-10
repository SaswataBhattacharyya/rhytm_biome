import { findJourney } from './storefront/journeys';

export type ReturnPlatform = 'web' | 'native' | 'android';

export const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const SLUG = '[a-z0-9](?:[a-z0-9-]{0,78}[a-z0-9])?';
const ORDER_DETAIL = new RegExp(`^/orders/${UUID}$`);
const TEST_DETAIL = new RegExp(`^/tests/${UUID}$`);
const PRODUCT_DETAIL = new RegExp(`^/products/${SLUG}$`);

type AdminCataloguePath =
  | `/admin/catalogue/${'tests' | 'kits' | 'products'}`
  | `/admin/catalogue/${'tests' | 'kits' | 'products'}/${string}/copy`;
export type AdminPath = '/admin' | '/admin/content/layouts/visibility' | '/admin/settings' | '/admin/coupons' | AdminCataloguePath;
export type AdminReturnPath = AdminPath | `${AdminCataloguePath}?${string}`;

const ADMIN_CATALOGUE = /^\/admin\/catalogue\/(?:(?:tests|kits|products)|(?:tests|kits|products)\/[a-z\d][a-z\d-]{0,159}\/copy)$/;

/** Exact internal paths a sign-in flow may return to. Everything else falls back. */
const ALLOW: Record<'web' | 'native', RegExp[]> = {
  web: [
    /^\/$/,
    /^\/tests$/,
    TEST_DETAIL,
    /^\/products$/,
    PRODUCT_DETAIL,
    /^\/marketplace$/,
    /^\/cart$/,
    /^\/checkout$/,
    /^\/orders$/,
    ORDER_DETAIL,
    /^\/experts$/,
    /^\/account$/,
    /^\/account\/(progress|log|reports|tests|profile|settings|addresses|privacy|help)$/,
    // Relay 13: staff Admin Hub. Returning here grants nothing: access is
    // decided by the protected GET on arrival.
    /^\/admin$/,
    /^\/admin\/settings$/,
    /^\/admin\/coupons$/,
    /^\/admin\/content\/layouts\/visibility$/,
    ADMIN_CATALOGUE,
  ],
  native: [
    /^\/$/,
    /^\/explore$/,
    // Relay 31 four-tab app and Account-owned screens.
    /^\/marketplace$/,
    /^\/profile$/,
    /^\/settings$/,
    new RegExp(`^/care/${UUID}$`),
    new RegExp(`^/reports/${UUID}$`),
    new RegExp(`^/catalog/test/${UUID}$`),
    new RegExp(`^/catalog/product/${SLUG}$`),
    /^\/cart$/,
    /^\/checkout$/,
    /^\/orders$/,
    ORDER_DETAIL,
    /^\/(log|progress|reports)$/,
    /^\/account$/,
    /^\/account-tests$/,
  ],
};

/** Review-only query parameters that may ride along (values are simple tokens). */
const SAFE_QUERY = new Set(['catalog', 'hide', 'backend', 'cartFault', 'authPreview']);

/** Path part only, for matching an intent to its page. */
export const returnPath = (url: string) => url.split('?', 1)[0];

export function journeyOrigin(slug: unknown, option: unknown, from?: unknown) {
  if (typeof slug !== 'string') return undefined;
  const entry = findJourney(slug);
  if (!entry) return undefined;
  const choice = entry.journey.options.find(({ key }) => key === option);
  const selected = choice && choice !== entry.journey.options[0] ? choice.key : undefined;
  const params = new URLSearchParams();
  if (selected) params.set('option', selected);
  if (from === 'marketplace-combos') params.set('from', from);
  const suffix = params.toString();
  return {
    href: `/journeys/${slug}${suffix ? `?${suffix}` : ''}`,
    query: `?journey=${slug}${suffix ? `&${suffix}` : ''}`,
  };
}

/** Restore a permitted in-app page. Authorization is checked by the destination. */
export function safeReturnTo(raw: string | null | undefined, platform: ReturnPlatform, fallback: string): string {
  if (typeof raw !== 'string' || !raw || raw.length > 1500 || /[\\#\s]/.test(raw)) return fallback;
  const path = returnPath(raw);
  const routes = ALLOW[platform === 'android' ? 'native' : platform];
  const journey = platform === 'web' && path.startsWith('/journeys/') && findJourney(path.slice('/journeys/'.length));
  if (!journey && !routes.some(pattern => pattern.test(path))) return fallback;
  const query = raw.slice(path.length + 1);
  if (!query) return path;
  if (query.includes('?') || /%(?![a-f\d]{2})/i.test(query)) return fallback;

  if (!ADMIN_CATALOGUE.test(path)) {
    if (raw.length > 300) return fallback;
    const valid = query.split('&').every(entry => {
      const [name, value, extra] = entry.split('=');
      if (extra !== undefined || !value || !/^[\w.,-]{1,120}$/.test(value)) return false;
      if (SAFE_QUERY.has(name)) return true;
      if (name === 'from' && ORDER_DETAIL.test(path)) return value === 'tests';
      // Relay 31: the app's Marketplace tab keeps its filter across sign-in.
      if (name === 'filter' && path === '/marketplace' && platform !== 'web') return ['all', 'kits', 'products', 'combos'].includes(value);
      if (platform !== 'web') return false;
      if (name === 'category' && path === '/marketplace') return value === 'kits' || value === 'products' || value === 'combos';
      if (name === 'from' && value === 'marketplace-combos') {
        return !!journey || ((TEST_DETAIL.test(path) || PRODUCT_DETAIL.test(path))
          && !!findJourney(new URLSearchParams(query).get('journey') ?? ''));
      }
      if (name === 'option' && journey) return journey.journey.options.some(option => option.key === value);
      if (TEST_DETAIL.test(path) || PRODUCT_DETAIL.test(path)) {
        if (name === 'journey') return !!findJourney(value);
        if (name === 'option') {
          const origin = new URLSearchParams(query).get('journey');
          return !!origin && !!findJourney(origin)?.journey.options.some(option => option.key === value);
        }
      }
      if (name === 'from' && TEST_DETAIL.test(path)) return value === 'marketplace' || value === 'marketplace-kits';
      if (name === 'from' && PRODUCT_DETAIL.test(path)) return value === 'marketplace' || value === 'marketplace-products';
      return false;
    });
    return valid ? raw : fallback;
  }

  const params = new URLSearchParams(query);
  const kept = new URLSearchParams();
  for (const [name, value] of params) {
    if (kept.has(name)) return fallback;
    if (name === 'search' && value.length <= 100 && !/[\u0000-\u001f\u007f]/.test(value)) {
      kept.set(name, value);
    } else if (name === 'status' && (value === 'published' || value === 'unpublished' || value === 'archived')) {
      kept.set(name, value);
    } else {
      return fallback;
    }
  }
  const suffix = kept.toString();
  return suffix ? `${path}?${suffix}` : path;
}

/** Sign-in link that resumes a known staff page and its inventory filters. */
export function adminSignInHref(path: AdminReturnPath): string {
  return `/sign-in?next=${encodeURIComponent(safeReturnTo(path, 'web', '/admin'))}`;
}
