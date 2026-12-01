/**
 * Publisher-only catalogue copy. Products can also have a category.
 *
 *   GET /v1/admin/catalogue/{kind}/{id}/copy                       (bearer)
 *   PUT /v1/admin/catalogue/{kind}/{id}/copy   Idempotency-Key     (bearer)
 *       body { base_revision, title, description, category? }
 *   → { data: { id, title, description, status, revision, category? } }
 *
 * Types come from Codex's generated client (type-only import). Responses are
 * validated strictly; a 2xx body that fails validation is `unavailable` with
 * code MALFORMED_RESPONSE (for a save this means the outcome is uncertain).
 *
 * Errors use DailyError (one mapping for every client): 401 unauthorized ·
 * 403 no publishing permission · 404 not_found · 409 conflict with code
 * REVISION_CONFLICT or IDEMPOTENCY_CONFLICT · 422 validation · 5xx
 * unavailable · no response → network.
 *
 * Text is plain text: the editor shows it in form fields and the storefront
 * renders it as text (React escapes it). Nothing here interprets markup.
 */
import type { components, operations } from '../../../../packages/api-client/src/schema';
import type { BackendMode } from '../daily/backend';
import { DailyError } from '../daily/backend';
import { createApiCaller } from '../daily/http';
import { isReportFamily } from '../storefront/tests';
import { isInventoryStatus, inventoryFilterParams, normaliseFilters, type InventoryFilters } from './inventory';

export type CopyRecord = components['schemas']['AdminCatalogueCopyResponse']['data'];
export type CopyInput = components['schemas']['AdminCatalogueCopyInput'];
export type PublicationInput = components['schemas']['AdminCataloguePublicationInput'];
export type CopyKind = operations['getAdminCatalogueCopy']['parameters']['path']['kind'];

export const COPY_KINDS: readonly CopyKind[] = ['tests', 'kits', 'products'];
/** API limits (18_OPENAPI AdminCatalogueCopyInput), counted in characters (code points). */
export const COPY_TITLE_MAX = 120;
export const COPY_DESCRIPTION_MAX = 1200;
export const COPY_REVISION_MAX = 2147483646;

export const isCopyKind = (v: unknown): v is CopyKind => typeof v === 'string' && (COPY_KINDS as readonly string[]).includes(v);

/**
 * Record ids this editor route accepts: the same shape the shared sign-in
 * return allowlist accepts for `/admin/catalogue/{kind}/{id}/copy`
 * (lowercase letters, digits and hyphens, ≤160). Anything else is shown as
 * "not found" without calling the API.
 */
export const COPY_ID = /^[a-z\d][a-z\d-]{0,159}$/;
export const isCopyId = (v: unknown): v is string => typeof v === 'string' && COPY_ID.test(v);

/** Characters as the API counts them (code points, not UTF-16 units). */
export const charCount = (s: string) => Array.from(s).length;

/** Plain-text normalisation applied before validation and saving. */
export function normaliseCopyText(s: string): string {
  return s.replace(/\r\n?/g, '\n').trim();
}

export interface CopyDraft {
  title: string;
  description: string;
  category?: NonNullable<CopyInput['category']> | null;
}

export type CopyFieldError = 'required' | 'tooLong';
export interface CopyValidation {
  title: CopyFieldError | null;
  description: CopyFieldError | null;
  ok: boolean;
}

export function validateCopy(d: CopyDraft): CopyValidation {
  const t = normaliseCopyText(d.title);
  const desc = normaliseCopyText(d.description);
  const title: CopyFieldError | null = !t ? 'required' : charCount(t) > COPY_TITLE_MAX ? 'tooLong' : null;
  const description: CopyFieldError | null = charCount(desc) > COPY_DESCRIPTION_MAX ? 'tooLong' : null;
  return { title, description, ok: !title && !description };
}

export function copyBody(baseRevision: number, d: CopyDraft, savedCategory?: CopyRecord['category']): CopyInput {
  return {
    base_revision: baseRevision,
    title: normaliseCopyText(d.title),
    description: normaliseCopyText(d.description),
    ...(d.category !== undefined && d.category !== (savedCategory ?? null) ? { category: d.category } : {}),
  };
}

/** True when the draft would save something different from `r`. */
export function copyDiffers(r: Pick<CopyRecord, 'title' | 'description' | 'category'>, d: CopyDraft): boolean {
  return normaliseCopyText(d.title) !== r.title || normaliseCopyText(d.description) !== r.description ||
    (d.category !== undefined && d.category !== (r.category ?? null));
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Strict parse of AdminCatalogueCopyResponse (additionalProperties: false). */
export function parseCopyResponse(json: unknown): CopyRecord | null {
  if (!isObj(json) || Object.keys(json).length !== 1 || !isObj(json.data)) return null;
  const d = json.data;
  const { id, title, description, status, revision, category, ...extra } = d;
  if (Object.keys(extra).length || (category !== undefined && !isReportFamily(category))) return null;
  if (typeof id !== 'string' || !id || typeof title !== 'string' || typeof description !== 'string') return null;
  if (!isInventoryStatus(status)) return null;
  if (typeof revision !== 'number' || !Number.isSafeInteger(revision) || revision < 1) return null;
  return { id, title, description, status, revision, ...(category !== undefined ? { category } : {}) };
}

export interface CopyPort {
  readonly mode: BackendMode;
  readonly label: string;
  get(accessToken: string, kind: CopyKind, id: string): Promise<CopyRecord>;
  /** Retry an uncertain save with the SAME body and key. */
  save(accessToken: string, kind: CopyKind, id: string, body: CopyInput, idempotencyKey: string): Promise<CopyRecord>;
  publish(accessToken: string, kind: CopyKind, id: string, body: PublicationInput, idempotencyKey: string): Promise<CopyRecord>;
}

export const copyApiPath = (kind: CopyKind, id: string) => `/v1/admin/catalogue/${kind}/${encodeURIComponent(id)}/copy`;

export function createHttpCopy(cfg: { apiBase: string; fetch?: typeof fetch; timeoutMs?: number }): CopyPort {
  const { call, base } = createApiCaller(cfg);
  const label = (() => {
    try {
      return new URL(base).host;
    } catch {
      return base;
    }
  })();
  async function run(token: string, method: 'GET' | 'PUT', kind: CopyKind, id: string, body?: CopyInput | PublicationInput, key?: string) {
    if (!isCopyKind(kind) || !isCopyId(id)) throw new DailyError('validation', 'Invalid record kind or ID.', 422, 'VALIDATION_FAILED');
    let json: unknown;
    try {
      const path = copyApiPath(kind, id);
      const endpoint = body && 'status' in body ? path.replace(/copy$/, 'publication') : path;
      json = await call<unknown>(token, method, endpoint, body ? { body, key } : {});
    } catch (e) {
      if (e instanceof DailyError) throw e;
      throw new DailyError('unavailable', 'Unexpected response from the catalogue service.', 200, 'MALFORMED_RESPONSE');
    }
    const r = parseCopyResponse(json);
    if (!r) throw new DailyError('unavailable', 'Unexpected response from the catalogue service.', 200, 'MALFORMED_RESPONSE');
    return r;
  }
  return {
    mode: 'connected',
    label,
    get: (t, kind, id) => run(t, 'GET', kind, id),
    save: (t, kind, id, body, key) => run(t, 'PUT', kind, id, body, key),
    publish: (t, kind, id, body, key) => run(t, 'PUT', kind, id, body, key),
  };
}

type Schemas = components['schemas'];
export type CatalogueDraftInput = Schemas['AdminTestDraftInput'] | Schemas['AdminProductDraftInput'];

export async function createCatalogueDraft(apiBase: string, token: string, input: CatalogueDraftInput, key: string) {
  const { call } = createApiCaller({ apiBase });
  const kind = 'slug' in input ? 'products' : 'tests';
  const json = await call<unknown>(token, 'POST', `/v1/admin/catalogue/${kind}`, { body: input, key });
  const record = parseCopyResponse(json);
  if (!record) throw new DailyError('unavailable', 'The draft save could not be confirmed.', 200, 'MALFORMED_RESPONSE');
  return record;
}

/** Retry-safe key for one save attempt (contract: 8–128 of [A-Za-z0-9._:-]). */
export function newCopyKey(): string {
  let rnd = '';
  const c = (globalThis as { crypto?: { getRandomValues?: (a: Uint8Array) => Uint8Array } }).crypto;
  if (c?.getRandomValues) {
    rnd = Array.from(c.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
  } else {
    for (let i = 0; i < 24; i++) rnd += Math.floor(Math.random() * 16).toString(16);
  }
  return `copy.${Date.now().toString(36)}.${rnd}`;
}

// ---------------------------------------------------------------------------
// Local links. The editor URL carries the originating list's filters
// (`?search=&status=`) so Back to Tests/Products and a sign-in round trip
// restore them. Filters are always parsed and rebuilt, never echoed.
// ---------------------------------------------------------------------------

export const COPY_LIST_PATH: Record<CopyKind, `/admin/catalogue/${CopyKind}`> = {
  tests: '/admin/catalogue/tests',
  kits: '/admin/catalogue/kits',
  products: '/admin/catalogue/products',
};

export function filtersFromQuery(query: string | URLSearchParams | null | undefined): InventoryFilters {
  const q = typeof query === 'string' ? new URLSearchParams(query.startsWith('?') ? query.slice(1) : query) : (query ?? new URLSearchParams());
  const status = q.get('status');
  return normaliseFilters({ search: q.get('search') ?? '', status: isInventoryStatus(status) ? status : null });
}

const withFilters = <P extends string>(path: P, f: InventoryFilters): P | `${P}?${string}` => {
  const qs = inventoryFilterParams(f).toString();
  return qs ? `${path}?${qs}` : path;
};

/** `/admin/catalogue/{kind}/{id}/copy[?search&status]` */
export function copyEditorHref(kind: CopyKind, id: string, from: InventoryFilters = { search: '', status: null }) {
  return withFilters(`/admin/catalogue/${kind}/${id}/copy` as `/admin/catalogue/${CopyKind}/${string}/copy`, normaliseFilters(from));
}

/** Back to Tests / Products with the originating list's filters. */
export function copyListHref(kind: CopyKind, from: InventoryFilters = { search: '', status: null }) {
  return withFilters(COPY_LIST_PATH[kind], normaliseFilters(from));
}

/** Staff-facing words per kind. */
export const COPY_WORDS: Record<CopyKind, { singular: string; list: string; aboutSection: string }> = {
  kits: { singular: 'kit', list: 'Kits', aboutSection: '' },
  tests: { singular: 'test', list: 'Tests', aboutSection: 'About this test' },
  products: { singular: 'product', list: 'Products', aboutSection: 'About this product' },
};
