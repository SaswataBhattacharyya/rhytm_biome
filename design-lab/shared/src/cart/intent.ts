/**
 * Pre-sign-in cart intent and safe return destinations (Relay 09).
 *
 * When a signed-out customer taps Add to cart, the detail page saves ONE
 * intent (item + selected option + where to come back to) and opens sign-in.
 * After any successful sign-in (password today; Google later) the customer
 * lands back on that detail page, sees the same selection and confirms the
 * add once. Nothing is ever added automatically from a sign-in callback.
 *
 * Scope: the intent belongs to the active pre-sign-in flow, not to an
 * account. It expires after 30 minutes, is consumed by confirm or dismiss,
 * and is cleared on sign-out. Web keeps it in sessionStorage (this tab only,
 * survives the provider redirect; it holds no credentials or tokens);
 * Android keeps it in memory.
 */
import type { CartItemRef } from './types';

export type ReturnPlatform = 'web' | 'android';

export interface CartIntent {
  v: 1;
  /** Random id binding the intent to the flow that created it. */
  flow: string;
  item: CartItemRef;
  /** Allowlisted internal destination (the originating detail page). */
  returnTo: string;
  createdAt: number;
}

export interface IntentStore {
  get(): CartIntent | null;
  set(intent: CartIntent): void;
  clear(): void;
}

export const INTENT_TTL_MS = 30 * 60 * 1000;
const KEY = 'rb.cartIntent.v1';

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const SLUG = '[a-z0-9](?:[a-z0-9-]{0,78}[a-z0-9])?';

/** Exact internal paths a sign-in flow may return to. Everything else falls back. */
const ALLOW: Record<ReturnPlatform, RegExp[]> = {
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
    /^\/admin\/content\/layouts\/visibility$/,
    // Relay 14: catalogue inventory pages (exact paths; filters are not carried).
    /^\/admin\/catalogue\/(tests|kits|products)$/,
  ],
  android: [
    /^\/explore$/,
    new RegExp(`^/catalog/test/${UUID}$`),
    new RegExp(`^/catalog/product/${SLUG}$`),
    /^\/cart$/,
    /^\/checkout$/,
    /^\/orders$/,
    new RegExp(`^/orders/${UUID}$`),
    /^\/(log|progress|reports)$/,
    /^\/account$/,
  ],
};

/** Review-only query parameters that may ride along (values are simple tokens). */
const SAFE_QUERY = new Set(['catalog', 'hide', 'backend', 'cartFault', 'authPreview']);

/**
 * Validate an internal return destination. Accepts only an allowlisted path,
 * optionally followed by review-only query parameters; rejects absolute
 * URLs, protocol-relative and backslash tricks, fragments, encoded slashes
 * and anything over 300 characters.
 */
export function safeReturnTo(raw: string | null | undefined, platform: ReturnPlatform, fallback: string): string {
  if (!raw || raw.length > 300 || /[\\#\s]|%2f|%5c/i.test(raw)) return fallback;
  const [path, query = ''] = raw.split('?', 2);
  if (!ALLOW[platform].some((re) => re.test(path))) return fallback;
  if (!query) return path;
  const kept: string[] = [];
  for (const part of query.split('&')) {
    const [k, v = ''] = part.split('=', 2);
    if (!SAFE_QUERY.has(k) || !/^[\w.,-]{1,120}$/.test(v)) return fallback;
    kept.push(`${k}=${v}`);
  }
  return `${path}?${kept.join('&')}`;
}

/** Path part only (for matching an intent to the page it belongs to). */
export const returnPath = (r: string) => r.split('?')[0];

function newFlowId() {
  const b = new Uint8Array(12);
  const c = (globalThis as { crypto?: { getRandomValues?: (a: Uint8Array) => Uint8Array } }).crypto;
  if (c?.getRandomValues) c.getRandomValues(b);
  else for (let i = 0; i < b.length; i++) b[i] = Math.floor(Math.random() * 256);
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
}

export function createIntent(item: CartItemRef, returnTo: string, platform: ReturnPlatform): CartIntent | null {
  const r = safeReturnTo(returnTo, platform, '');
  if (!r) return null;
  return { v: 1, flow: newFlowId(), item: { ...item }, returnTo: r, createdAt: Date.now() };
}

function valid(v: unknown, platform: ReturnPlatform): CartIntent | null {
  const i = v as CartIntent | null;
  if (!i || i.v !== 1 || typeof i.flow !== 'string' || !i.item || typeof i.createdAt !== 'number') return null;
  if (i.item.kind !== 'test' && i.item.kind !== 'sku') return null;
  if (typeof i.item.subject_id !== 'string' || !new RegExp(`^${UUID}$`).test(i.item.subject_id)) return null;
  if (Date.now() - i.createdAt > INTENT_TTL_MS || Date.now() < i.createdAt - 60_000) return null;
  if (safeReturnTo(i.returnTo, platform, '') !== i.returnTo) return null;
  return i;
}

export function memoryIntentStore(platform: ReturnPlatform = 'android'): IntentStore {
  let cur: CartIntent | null = null;
  return {
    get: () => (cur = valid(cur, platform)),
    set: (i) => {
      cur = valid(i, platform);
    },
    clear: () => {
      cur = null;
    },
  };
}

/** sessionStorage-backed store (web). Falls back to memory when storage throws. */
export function sessionIntentStore(storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null): IntentStore {
  const mem = memoryIntentStore('web');
  if (!storage) return mem;
  return {
    get() {
      try {
        const raw = storage.getItem(KEY);
        const i = raw ? valid(JSON.parse(raw), 'web') : null;
        if (!i && raw) storage.removeItem(KEY);
        return i;
      } catch {
        return mem.get();
      }
    },
    set(i) {
      try {
        storage.setItem(KEY, JSON.stringify(i));
      } catch {
        mem.set(i);
      }
    },
    clear() {
      try {
        storage.removeItem(KEY);
      } catch {
        /* ignore */
      }
      mem.clear();
    },
  };
}
