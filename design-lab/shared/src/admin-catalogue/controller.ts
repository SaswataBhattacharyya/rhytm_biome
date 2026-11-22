/**
 * Inventory list controller (Relay 14) — platform-neutral state behind each
 * Admin Hub catalogue page.
 *
 * - Access is decided only by the protected GET: 401 (after the session's one
 *   refresh) → signed out; 403 → denied. Nothing renders rows before a 200.
 * - Changing search or status restarts paging from the first page. Every read
 *   carries a generation number; a response from an older generation (a read
 *   still in flight when the filters changed) is discarded, never shown.
 * - "Load more" follows `next_cursor` for the current filters only; rows are
 *   de-duplicated by id so a repeated page can't duplicate entries.
 * - A failed first page shows Retry (same filters). A failed later page keeps
 *   the loaded rows and offers Retry for that page (same cursor).
 */
import { isDailyError } from '../daily/backend';
import type { AuthorizedRunner } from '../publishing/editor';
import {
  INVENTORY_PAGE_SIZE,
  normaliseFilters,
  type InventoryFilters,
  type InventoryItem,
  type InventoryKind,
  type InventoryPort,
} from './inventory';

export type InventoryAccess = 'unknown' | 'granted' | 'signedOut' | 'expired' | 'denied';

export interface InventoryState {
  kind: InventoryKind;
  filters: InventoryFilters;
  access: InventoryAccess;
  /** loading = first page; more = next page; error = first page failed; errorMore = next page failed. */
  phase: 'idle' | 'loading' | 'more' | 'ready' | 'error' | 'errorMore';
  rows: InventoryItem[];
  nextCursor: string | null;
  /** Pages loaded for the current filters. */
  pages: number;
  message: string | null;
  generation: number;
  /** Responses discarded because filters changed while they were in flight (evidence). */
  discarded: number;
}

type Listener = (s: InventoryState) => void;

export class InventoryListController {
  private st: InventoryState;
  private listeners = new Set<Listener>();

  constructor(
    private readonly port: InventoryPort,
    private readonly session: AuthorizedRunner,
    kind: InventoryKind,
    initial: Partial<InventoryFilters> = {},
    private readonly pageSize = INVENTORY_PAGE_SIZE,
  ) {
    this.st = {
      kind,
      filters: normaliseFilters(initial),
      access: 'unknown',
      phase: 'idle',
      rows: [],
      nextCursor: null,
      pages: 0,
      message: null,
      generation: 0,
      discarded: 0,
    };
  }

  get state() {
    return this.st;
  }

  subscribe(fn: Listener) {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private set(p: Partial<InventoryState>) {
    this.st = { ...this.st, ...p };
    for (const fn of this.listeners) fn(this.st);
  }

  /** Session changed: signed out → no read; signed in → first page. */
  async load(signedIn: boolean, expired = false): Promise<void> {
    if (!signedIn) {
      this.set({ access: expired ? 'expired' : 'signedOut', phase: 'idle', rows: [], nextCursor: null, pages: 0, generation: this.st.generation + 1 });
      return;
    }
    await this.first();
  }

  /** Apply new filters; restarts paging when they differ (or when forced). */
  async setFilters(next: Partial<InventoryFilters>, force = false): Promise<void> {
    const f = normaliseFilters({ ...this.st.filters, ...next });
    if (!force && f.search === this.st.filters.search && f.status === this.st.filters.status && this.st.phase !== 'error') return;
    this.set({ filters: f });
    if (this.st.access === 'signedOut' || this.st.access === 'expired' || this.st.access === 'denied') return;
    await this.first();
  }

  /** Retry whichever read failed. */
  async retry(): Promise<void> {
    if (this.st.phase === 'errorMore') return this.more();
    return this.first();
  }

  async more(): Promise<void> {
    if (!this.st.nextCursor || this.st.phase === 'loading' || this.st.phase === 'more') return;
    const gen = this.st.generation;
    const cursor = this.st.nextCursor;
    const { kind, filters } = this.st;
    this.set({ phase: 'more', message: null });
    try {
      const page = await this.session.authorized((t) => this.port.list(t, kind, filters, cursor, this.pageSize));
      if (gen !== this.st.generation) return this.discard();
      const seen = new Set(this.st.rows.map((r) => r.id));
      this.set({
        rows: [...this.st.rows, ...page.data.filter((r) => !seen.has(r.id))],
        nextCursor: page.meta.next_cursor,
        pages: this.st.pages + 1,
        phase: 'ready',
        access: 'granted',
      });
    } catch (e) {
      if (gen !== this.st.generation) return this.discard();
      this.fail(e, 'errorMore');
    }
  }

  private async first(): Promise<void> {
    const gen = this.st.generation + 1;
    const { kind, filters } = this.st;
    this.set({ generation: gen, phase: 'loading', rows: [], nextCursor: null, pages: 0, message: null });
    try {
      const page = await this.session.authorized((t) => this.port.list(t, kind, filters, null, this.pageSize));
      if (gen !== this.st.generation) return this.discard();
      this.set({ rows: page.data, nextCursor: page.meta.next_cursor, pages: 1, phase: 'ready', access: 'granted' });
    } catch (e) {
      if (gen !== this.st.generation) return this.discard();
      this.fail(e, 'error');
    }
  }

  private discard() {
    this.set({ discarded: this.st.discarded + 1 });
  }

  private fail(e: unknown, phase: 'error' | 'errorMore') {
    if (isDailyError(e) && (e.kind === 'unauthorized' || e.kind === 'session_expired')) {
      this.set({ access: e.kind === 'session_expired' ? 'expired' : 'signedOut', phase: 'idle', rows: [], nextCursor: null, pages: 0 });
      return;
    }
    if (isDailyError(e) && e.status === 403) {
      this.set({ access: 'denied', phase: 'idle', rows: [], nextCursor: null, pages: 0 });
      return;
    }
    const message =
      isDailyError(e) && e.kind === 'network'
        ? 'No connection to the catalogue service.'
        : isDailyError(e) && e.kind === 'validation'
          ? 'The catalogue service didn’t accept these filters. Clear them and try again.'
          : 'The catalogue service is temporarily unavailable.';
    this.set({ phase, message });
  }
}
