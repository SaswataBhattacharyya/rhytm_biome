/**
 * SYNTHETIC catalogue inventory adapter (Relay 14).
 *
 * Same GET contract as /v1/admin/catalogue/{kind}: publisher-only (decided by
 * the service-side publisher list, not the client), rows ordered by record ID,
 * case-insensitive title search, status filter, limit, and an opaque cursor
 * bound to its kind and filters (a cursor reused under different filters is
 * rejected with 422, so a filter change must restart paging).
 *
 * Used only when the client is not configured for the connected API. Rows are
 * invented placeholders labelled synthetic; they are not the pilot inventory.
 * The storefront's presentation-only test previews are deliberately absent.
 */
import { DailyError } from '../daily/backend';
import type { InventoryFilters, InventoryItem, InventoryKind, InventoryPort, InventoryResponse } from './inventory';
import { INVENTORY_PAGE_SIZE, isInventoryKind } from './inventory';

export type InventoryFault = 'none' | 'fail' | 'network' | 'malformed';

export interface InventoryFixture extends InventoryPort {
  controls: { fault: InventoryFault; latency: number; latencyNext: number | null };
  stats: { reads: number; byKind: Record<InventoryKind, number>; rejected: number };
  rows: Record<InventoryKind, InventoryItem[]>;
}

const T = (n: number) => `a0000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const K = (n: number) => `c0000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const P = (n: number) => `b0000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

const PRODUCT_NAMES = [
  'Sample storage pouch',
  'Specimen collection spoon',
  'Insulated return sleeve',
  'Prepaid return envelope',
  'Cold-pack insert',
  'Gloves, pair',
  'Absorbent sheet',
  'Instruction card',
];

function seed(): Record<InventoryKind, InventoryItem[]> {
  const tests: InventoryItem[] = [
    { id: T(1), title: 'Gut microbiome test', status: 'published', linked_test_id: null },
    { id: T(2), title: 'Skin microbiome test', status: 'unpublished', linked_test_id: null },
    { id: T(3), title: 'Vaginal microbiome test', status: 'unpublished', linked_test_id: null },
    { id: T(4), title: 'Gut microbiome test (draft wording)', status: 'unpublished', linked_test_id: null },
  ];
  const kits: InventoryItem[] = [
    { id: K(1), title: 'Gut microbiome kit', status: 'published', linked_test_id: T(1) },
    { id: K(2), title: 'Skin microbiome kit', status: 'unpublished', linked_test_id: T(2) },
    { id: K(3), title: 'Vaginal microbiome kit', status: 'unpublished', linked_test_id: T(3) },
  ];
  const products: InventoryItem[] = [];
  for (let i = 1; i <= 28; i++) {
    const name = i <= PRODUCT_NAMES.length ? PRODUCT_NAMES[i - 1] : `Synthetic paging product ${String(i).padStart(2, '0')}`;
    products.push({ id: P(i), title: name, status: i === 1 || i % 3 === 0 ? 'published' : 'unpublished', linked_test_id: i === 2 ? T(1) : null });
  }
  return { tests, kits, products };
}

const fhash = (kind: InventoryKind, f: InventoryFilters) => `${kind}|${f.search.toLowerCase()}|${f.status ?? ''}`;
const enc = (o: unknown) => 'fx.' + btoa(JSON.stringify(o)).replace(/=+$/, '');
function dec(c: string): { after: string; f: string } | null {
  try {
    if (!c.startsWith('fx.')) return null;
    const o = JSON.parse(atob(c.slice(3)));
    return typeof o?.after === 'string' && typeof o?.f === 'string' ? o : null;
  } catch {
    return null;
  }
}

export function createInventoryFixture(opts: { userIdFor: (accessToken: string) => string; publishers: readonly string[]; latency?: number }): InventoryFixture {
  const controls = { fault: 'none' as InventoryFault, latency: opts.latency ?? 300, latencyNext: null as number | null };
  const stats = { reads: 0, byKind: { tests: 0, kits: 0, products: 0 } as Record<InventoryKind, number>, rejected: 0 };
  const rows = seed();
  return {
    mode: 'fixture',
    label: 'synthetic inventory',
    controls,
    stats,
    rows,
    async list(token, kind, filters, cursor, limit = INVENTORY_PAGE_SIZE): Promise<InventoryResponse> {
      stats.reads += 1;
      const ms = controls.latencyNext ?? controls.latency;
      controls.latencyNext = null;
      await new Promise((r) => setTimeout(r, ms));
      let uid: string;
      try {
        uid = opts.userIdFor(token);
      } catch {
        throw new DailyError('unauthorized', 'Sign in to continue.', 401, 'UNAUTHORIZED');
      }
      if (!opts.publishers.includes(uid)) throw new DailyError('consent_required', 'Publishing permission required.', 403, 'FORBIDDEN');
      const fault = controls.fault;
      controls.fault = 'none';
      if (fault === 'fail') throw new DailyError('unavailable', 'Request temporarily unavailable.', 503, 'UNAVAILABLE');
      if (fault === 'network') throw new DailyError('network', 'No connection to the service.');
      if (fault === 'malformed') throw new DailyError('unavailable', 'Unexpected response from the catalogue service.', 200, 'MALFORMED_RESPONSE');
      if (!isInventoryKind(kind) || filters.search.length > 100 || !Number.isInteger(limit) || limit < 1 || limit > 100) {
        stats.rejected += 1;
        throw new DailyError('validation', 'Invalid filters or catalogue kind.', 422, 'VALIDATION_FAILED');
      }
      stats.byKind[kind] += 1;
      let after = '';
      if (cursor) {
        const c = dec(cursor);
        if (!c || c.f !== fhash(kind, filters)) {
          stats.rejected += 1;
          throw new DailyError('validation', 'Invalid filters or catalogue kind.', 422, 'VALIDATION_FAILED');
        }
        after = c.after;
      }
      const q = filters.search.toLowerCase();
      const all = rows[kind]
        .filter((r) => (!q || r.title.toLowerCase().includes(q)) && (!filters.status || r.status === filters.status))
        .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
      const rest = after ? all.filter((r) => r.id > after) : all;
      const page = rest.slice(0, limit);
      const more = rest.length > limit;
      return {
        data: page.map((r) => ({ ...r })),
        meta: { next_cursor: more ? enc({ after: page[page.length - 1].id, f: fhash(kind, filters) }) : null },
      };
    },
  };
}
