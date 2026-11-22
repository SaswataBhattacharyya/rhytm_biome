/**
 * Published catalogue visibility (Relay 13, plans 19 and 36).
 *
 * The publishing contract (18_OPENAPI.yaml) carries ONE immutable published
 * revision with two switches:
 *   GET /v1/app/layouts/catalogue-visibility                 public read
 *   GET /v1/admin/content/layouts/catalogue-visibility       publisher read
 *   PUT /v1/admin/content/layouts/catalogue-visibility       publish (Idempotency-Key)
 * Response: { data: { revision, published_at, hidden: { 'test.description', 'product.description' } } }
 * `true` means hidden. The switches govern only the optional description
 * bodies; title, price, specimen, eligibility, variants, navigation and the
 * add-to-cart step are never configurable.
 *
 * Every response is validated strictly before use. A malformed body is
 * treated like a failed read, so a client keeps its last valid revision.
 */
import type { CatalogSectionKey } from '../catalog/visibility';

export const PUBLISHED_VISIBILITY_KEYS = ['test.description', 'product.description'] as const;
export type PublishedVisibilityKey = (typeof PUBLISHED_VISIBILITY_KEYS)[number];

/** true = hidden. Matches components.schemas.CatalogueVisibilitySettings. */
export type HiddenSettings = Record<PublishedVisibilityKey, boolean>;

export interface PublishedVisibility {
  revision: number;
  /** ISO date-time from the server. */
  publishedAt: string;
  hidden: HiddenSettings;
}

/** Matches components.schemas.CatalogueVisibilityPublish. */
export interface VisibilityPublishBody {
  base_revision: number;
  hidden: HiddenSettings;
}

const MAX_REVISION = 2147483646;

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Strict parse of `hidden`: exactly the two keys, both boolean. */
export function parseHiddenSettings(v: unknown): HiddenSettings | null {
  if (!isObj(v)) return null;
  const keys = Object.keys(v);
  if (keys.length !== PUBLISHED_VISIBILITY_KEYS.length) return null;
  for (const k of PUBLISHED_VISIBILITY_KEYS) if (typeof v[k] !== 'boolean') return null;
  return { 'test.description': v['test.description'] as boolean, 'product.description': v['product.description'] as boolean };
}

/** Strict parse of CatalogueVisibilityResponse. null when malformed. */
export function parseVisibilityResponse(json: unknown): PublishedVisibility | null {
  if (!isObj(json) || !isObj(json.data)) return null;
  if (Object.keys(json).length !== 1) return null;
  const d = json.data;
  if (Object.keys(d).length !== 3) return null;
  const { revision, published_at: publishedAt } = d;
  if (typeof revision !== 'number' || !Number.isInteger(revision) || revision < 1 || revision > MAX_REVISION + 1) return null;
  if (typeof publishedAt !== 'string' || Number.isNaN(Date.parse(publishedAt))) return null;
  const hidden = parseHiddenSettings(d.hidden);
  if (!hidden) return null;
  return { revision, publishedAt, hidden };
}

/** The keys a renderer must treat as hidden for this revision. */
export function publishedHiddenKeys(v: PublishedVisibility | null): CatalogSectionKey[] {
  if (!v) return [];
  return PUBLISHED_VISIBILITY_KEYS.filter((k) => v.hidden[k]);
}

export const sameHidden = (a: HiddenSettings, b: HiddenSettings) => PUBLISHED_VISIBILITY_KEYS.every((k) => a[k] === b[k]);

export const changedKeys = (from: HiddenSettings, to: HiddenSettings) => PUBLISHED_VISIBILITY_KEYS.filter((k) => from[k] !== to[k]);

/**
 * Editor rows: what each switch changes on each platform. Copy is shown to
 * staff on the Visibility screen; `search` feeds the filter box.
 */
export const VISIBILITY_ROWS: readonly {
  key: PublishedVisibilityKey;
  name: string;
  screen: string;
  platforms: readonly ('web' | 'android')[];
  web: string;
  android: string;
  keeps: string;
}[] = [
  {
    key: 'test.description',
    name: 'Test detail · description',
    screen: 'Test detail',
    platforms: ['web', 'android'],
    web: 'Removes “About this test” and its space from every test page on the website.',
    android: 'Removes “About this test” from every test screen in the app.',
    keeps: 'Title, price, specimen, eligibility, kit choice, navigation and Add kit to cart stay as they are.',
  },
  {
    key: 'product.description',
    name: 'Product detail · description',
    screen: 'Product detail',
    platforms: ['web', 'android'],
    web: 'Removes “About this product” and its space from every product page on the website.',
    android: 'Removes “About this product” from every product screen in the app.',
    keeps: 'Title, gallery, sizes, price, availability, navigation and Add to cart stay as they are.',
  },
];

export function matchesVisibilitySearch(row: (typeof VISIBILITY_ROWS)[number], query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [row.name, row.key, row.screen, ...row.platforms, row.web, row.android].join(' ').toLowerCase().includes(q);
}

/** Retry-safe key for one save attempt (contract: 8–128 of [A-Za-z0-9._:-]). */
export function newPublishKey(): string {
  let rnd = '';
  const c = (globalThis as { crypto?: { getRandomValues?: (a: Uint8Array) => Uint8Array } }).crypto;
  if (c?.getRandomValues) {
    const a = c.getRandomValues(new Uint8Array(12));
    rnd = Array.from(a, (b) => b.toString(16).padStart(2, '0')).join('');
  } else {
    for (let i = 0; i < 24; i++) rnd += Math.floor(Math.random() * 16).toString(16);
  }
  return `vis.${Date.now().toString(36)}.${rnd}`;
}

export const PUBLISH_KEY_PATTERN = /^[A-Za-z0-9._:-]{8,128}$/;
