export type ReturnPlatform = 'web' | 'native' | 'android';

export const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const SLUG = '[a-z0-9](?:[a-z0-9-]{0,78}[a-z0-9])?';

type AdminCataloguePath =
  | `/admin/catalogue/${'tests' | 'kits' | 'products'}`
  | `/admin/catalogue/${'tests' | 'kits' | 'products'}/${string}/copy`;
export type AdminPath = '/admin' | '/admin/content/layouts/visibility' | '/admin/settings' | AdminCataloguePath;
export type AdminReturnPath = AdminPath | `${AdminCataloguePath}?${string}`;

const ADMIN_CATALOGUE = /^\/admin\/catalogue\/(?:(?:tests|kits|products)|(?:tests|kits|products)\/[a-z\d][a-z\d-]{0,159}\/copy)$/;

/** Exact internal paths a sign-in flow may return to. Everything else falls back. */
const ALLOW: Record<'web' | 'native', RegExp[]> = {
  web: [
    /^\/$/,
    /^\/tests$/,
    new RegExp(`^/tests/${UUID}$`),
    /^\/products$/,
    new RegExp(`^/products/${SLUG}$`),
    /^\/cart$/,
    /^\/checkout$/,
    /^\/orders$/,
    new RegExp(`^/orders/${UUID}$`),
    /^\/experts$/,
    /^\/account$/,
    /^\/account\/(progress|log|reports|tests)$/,
    // Relay 13: staff Admin Hub. Returning here grants nothing: access is
    // decided by the protected GET on arrival.
    /^\/admin$/,
    /^\/admin\/settings$/,
    /^\/admin\/content\/layouts\/visibility$/,
    ADMIN_CATALOGUE,
  ],
  native: [
    /^\/explore$/,
    new RegExp(`^/catalog/test/${UUID}$`),
    new RegExp(`^/catalog/product/${SLUG}$`),
    /^\/cart$/,
    /^\/checkout$/,
    /^\/orders$/,
    new RegExp(`^/orders/${UUID}$`),
    /^\/(log|progress|reports)$/,
    /^\/account$/,
    /^\/account-tests$/,
  ],
};

/** Review-only query parameters that may ride along (values are simple tokens). */
const SAFE_QUERY = new Set(['catalog', 'hide', 'backend', 'cartFault', 'authPreview']);

/** Path part only, for matching an intent to its page. */
export const returnPath = (url: string) => url.split('?', 1)[0];

/** Restore a permitted in-app page. Authorization is checked by the destination. */
export function safeReturnTo(raw: string | null | undefined, platform: ReturnPlatform, fallback: string): string {
  if (typeof raw !== 'string' || !raw || raw.length > 1500 || /[\\#\s]/.test(raw)) return fallback;
  const path = returnPath(raw);
  const routes = ALLOW[platform === 'android' ? 'native' : platform];
  if (!routes.some(pattern => pattern.test(path))) return fallback;
  const query = raw.slice(path.length + 1);
  if (!query) return path;
  if (query.includes('?') || /%(?![a-f\d]{2})/i.test(query)) return fallback;

  if (!ADMIN_CATALOGUE.test(path)) {
    if (raw.length > 300) return fallback;
    const valid = query.split('&').every(entry => {
      const [name, value, extra] = entry.split('=');
      return extra === undefined && SAFE_QUERY.has(name) && /^[\w.,-]{1,120}$/.test(value ?? '');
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
