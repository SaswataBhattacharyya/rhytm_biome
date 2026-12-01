/**
 * Admin Hub catalogue inventory (Relay 14) — read-only, publisher-only.
 *
 *   GET /v1/admin/catalogue/{kind}?search&status&limit&cursor      (bearer)
 *   → { data: [{ id, title, status, linked_test_id }], meta: { next_cursor } }
 *
 * Types come from Codex's generated client (type-only import, same pattern
 * as cart/catalog/orders). Responses are validated strictly; a body that
 * fails validation is treated as `unavailable`, never rendered.
 *
 * Errors use DailyError so SessionManager.authorized refreshes once on 401:
 *   401 unauthorized · 403 (status 403) no publishing permission · 422 invalid
 *   filter/cursor/kind · 5xx or malformed → unavailable · no response → network.
 *
 * Each kit offer has its own publication status and belongs to one test.
 */
import type { components, operations } from '../../../../packages/api-client/src/schema';
import { DailyError } from '../daily/backend';
import type { BackendMode } from '../daily/backend';
import { createApiCaller } from '../daily/http';

export type InventoryItem = components['schemas']['AdminCatalogueInventoryItem'];
export type InventoryResponse = components['schemas']['AdminCatalogueInventoryResponse'];
export type InventoryKind = operations['listAdminCatalogueInventory']['parameters']['path']['kind'];
export type InventoryStatus = InventoryItem['status'];
export type InventoryQuery = NonNullable<operations['listAdminCatalogueInventory']['parameters']['query']>;

export const INVENTORY_KINDS: readonly InventoryKind[] = ['tests', 'kits', 'products'];
export const INVENTORY_PAGE_SIZE = 25;
export const INVENTORY_SEARCH_MAX = 100;

export const isInventoryKind = (v: unknown): v is InventoryKind => typeof v === 'string' && (INVENTORY_KINDS as readonly string[]).includes(v);

/** Staff-facing copy per page. Kits are explicitly linked kit OFFERS. */
export const INVENTORY_COPY: Record<
  InventoryKind,
  { title: string; singular: string; plural: string; lede: string; path: `/admin/catalogue/${InventoryKind}`; hub: string }
> = {
  tests: {
    title: 'Tests',
    singular: 'test',
    plural: 'tests',
    lede: 'Every catalogue test, including unpublished ones. Customers see only published tests.',
    path: '/admin/catalogue/tests',
    hub: 'Published and unpublished catalogue tests.',
  },
  kits: {
    title: 'Kits',
    singular: 'linked kit offer',
    plural: 'linked kit offers',
    lede: 'Manage whether each linked kit can be ordered from its test page.',
    path: '/admin/catalogue/kits',
    hub: 'Publish or hide the kit linked to each test.',
  },
  products: {
    title: 'Products',
    singular: 'product',
    plural: 'products',
    lede: 'Every standalone product, including unpublished ones. Customers see only published products.',
    path: '/admin/catalogue/products',
    hub: 'Published and unpublished standalone products.',
  },
};

export const STATUS_LABEL: Record<InventoryStatus, string> = { published: 'Published', unpublished: 'Unpublished', archived: 'Archived' };
export const isInventoryStatus = (value: unknown): value is InventoryStatus =>
  typeof value === 'string' && Object.prototype.hasOwnProperty.call(STATUS_LABEL, value);

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Strict parse of AdminCatalogueInventoryResponse (additionalProperties: false). */
export function parseInventoryResponse(json: unknown): InventoryResponse | null {
  if (!isObj(json) || Object.keys(json).length !== 2 || !Array.isArray(json.data) || !isObj(json.meta)) return null;
  const meta = json.meta;
  if (Object.keys(meta).length !== 1 || !('next_cursor' in meta)) return null;
  const nc = meta.next_cursor;
  if (!(nc === null || (typeof nc === 'string' && nc.length >= 1 && nc.length <= 160))) return null;
  const data: InventoryItem[] = [];
  for (const r of json.data) {
    if (!isObj(r) || Object.keys(r).length !== 4) return null;
    const { id, title, status, linked_test_id } = r;
    if (typeof id !== 'string' || !id || typeof title !== 'string') return null;
    if (!isInventoryStatus(status)) return null;
    if (!(linked_test_id === null || typeof linked_test_id === 'string')) return null;
    data.push({ id, title, status, linked_test_id });
  }
  return { data, meta: { next_cursor: nc } };
}

/** Normalised filters: trimmed search (≤100), optional status. */
export interface InventoryFilters {
  search: string;
  status: InventoryStatus | null;
}

export function normaliseFilters(f: Partial<InventoryFilters>): InventoryFilters {
  const search = (f.search ?? '').trim().slice(0, INVENTORY_SEARCH_MAX);
  const status = isInventoryStatus(f.status) ? f.status : null;
  return { search, status };
}

/** Filters used in both the public URL of a staff page and its protected reads. */
export function inventoryFilterParams(f: InventoryFilters): URLSearchParams {
  const q = new URLSearchParams();
  if (f.search) q.set('search', f.search);
  if (f.status) q.set('status', f.status);
  return q;
}

/** Query string for one page (only set parameters). */
export function inventoryQueryString(f: InventoryFilters, cursor: string | null, limit = INVENTORY_PAGE_SIZE): string {
  const q = inventoryFilterParams(f);
  q.set('limit', String(limit));
  if (cursor) q.set('cursor', cursor);
  return q.toString();
}

export interface InventoryPort {
  readonly mode: BackendMode;
  readonly label: string;
  list(accessToken: string, kind: InventoryKind, filters: InventoryFilters, cursor: string | null, limit?: number): Promise<InventoryResponse>;
}

export const inventoryPath = (kind: InventoryKind) => `/v1/admin/catalogue/${kind}`;

export function createHttpInventory(cfg: { apiBase: string; fetch?: typeof fetch; timeoutMs?: number }): InventoryPort {
  const { call, base } = createApiCaller(cfg);
  const label = (() => {
    try {
      return new URL(base).host;
    } catch {
      return base;
    }
  })();
  return {
    mode: 'connected',
    label,
    async list(token, kind, filters, cursor, limit = INVENTORY_PAGE_SIZE) {
      if (!isInventoryKind(kind)) throw new DailyError('validation', 'Unknown catalogue kind.', 422, 'VALIDATION_FAILED');
      let json: unknown;
      try {
        json = await call<unknown>(token, 'GET', `${inventoryPath(kind)}?${inventoryQueryString(filters, cursor, limit)}`);
      } catch (e) {
        if (e instanceof DailyError) throw e;
        throw new DailyError('unavailable', 'Unexpected response from the catalogue service.', 200, 'MALFORMED_RESPONSE');
      }
      const page = parseInventoryResponse(json);
      if (!page) throw new DailyError('unavailable', 'Unexpected response from the catalogue service.', 200, 'MALFORMED_RESPONSE');
      return page;
    },
  };
}
