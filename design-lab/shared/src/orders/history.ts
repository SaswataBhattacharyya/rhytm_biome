/**
 * Your orders: account-scoped sandbox order history and order detail
 * (Relay 11), shared by web and Android.
 *
 * One OrderHistory per account, created and disposed with the cart
 * controller. Every response is checked against the initiating account and
 * the current load generation before it is shown, so a slow page from a
 * previous account (or a superseded reload) is never drawn. Nothing is
 * persisted: history and details are read from the API each time.
 */
import { isDailyError } from '../daily/backend';
import type { SessionManager } from '../daily/session';
import type { OrdersBackend } from './backend';
import { ORDER_PAGE_SIZE, isOrderId, type Order } from './types';

export type ListStatus = 'idle' | 'loading' | 'ready' | 'error';
export type DetailStatus = 'loading' | 'ready' | 'missing' | 'error';

export interface HistoryState {
  list: {
    status: ListStatus;
    items: Order[];
    nextCursor: string | null;
    more: 'idle' | 'loading' | 'error';
    message: string | null;
  };
  details: Record<string, { status: DetailStatus; order: Order | null; message: string | null }>;
}

type Listener = (s: HistoryState) => void;

export const HISTORY_MESSAGES = {
  offline: 'We couldn’t load your orders. Check your connection and try again.',
  session: 'Your session ended. Sign in again to see your orders.',
  missing: 'We couldn’t find this order in your account.',
  detailOffline: 'We couldn’t load this order. Check your connection and try again.',
  more: 'We couldn’t load more orders. Try again.',
} as const;

function failure(e: unknown, offline: string): string {
  const kind = isDailyError(e) ? e.kind : 'network';
  return kind === 'unauthorized' || kind === 'session_expired' ? HISTORY_MESSAGES.session : offline;
}

export class OrderHistory {
  private st: HistoryState = { list: { status: 'idle', items: [], nextCursor: null, more: 'idle', message: null }, details: {} };
  private listeners = new Set<Listener>();
  private gen = 0;
  private disposed = false;
  private readonly userId: string | null;

  constructor(
    private readonly session: SessionManager,
    readonly backend: OrdersBackend,
    readonly pageSize = ORDER_PAGE_SIZE,
  ) {
    this.userId = session.state.userId;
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

  dispose() {
    this.disposed = true;
    this.gen += 1;
    this.listeners.clear();
  }

  private set(patch: Partial<HistoryState>) {
    if (this.disposed) return;
    this.st = { ...this.st, ...patch };
    for (const fn of this.listeners) fn(this.st);
  }

  private live(gen: number) {
    return !this.disposed && gen === this.gen && this.session.state.userId === this.userId;
  }

  /** First page (also used for Try again and pull-to-refresh). */
  async loadFirst(): Promise<void> {
    const gen = ++this.gen;
    const keep = this.st.list.status === 'ready' ? this.st.list.items : [];
    this.set({ list: { status: keep.length ? 'ready' : 'loading', items: keep, nextCursor: keep.length ? this.st.list.nextCursor : null, more: 'idle', message: null } });
    try {
      const page = await this.session.authorized((t) => this.backend.list(t, { limit: this.pageSize }));
      if (!this.live(gen)) return;
      this.set({ list: { status: 'ready', items: page.data, nextCursor: page.next_cursor, more: 'idle', message: null } });
    } catch (e) {
      if (!this.live(gen)) return;
      this.set({ list: { status: 'error', items: [], nextCursor: null, more: 'idle', message: failure(e, HISTORY_MESSAGES.offline) } });
    }
  }

  /** Next page after the last shown order. */
  async loadMore(): Promise<number> {
    const l = this.st.list;
    if (l.status !== 'ready' || !l.nextCursor || l.more === 'loading') return 0;
    const gen = this.gen;
    const cursor = l.nextCursor;
    this.set({ list: { ...l, more: 'loading' } });
    try {
      const page = await this.session.authorized((t) => this.backend.list(t, { limit: this.pageSize, cursor }));
      if (!this.live(gen) || this.st.list.nextCursor !== cursor) return 0;
      const seen = new Set(this.st.list.items.map((o) => o.id));
      const added = page.data.filter((o) => !seen.has(o.id));
      this.set({ list: { ...this.st.list, items: [...this.st.list.items, ...added], nextCursor: page.next_cursor, more: 'idle', message: null } });
      return added.length;
    } catch (e) {
      if (!this.live(gen)) return 0;
      this.set({ list: { ...this.st.list, more: 'error', message: failure(e, HISTORY_MESSAGES.more) } });
      return 0;
    }
  }

  /** Open one order (detail page, confirmation, or a reopened link). */
  async open(id: string): Promise<void> {
    if (!isOrderId(id)) {
      this.setDetail(id, { status: 'missing', order: null, message: HISTORY_MESSAGES.missing });
      return;
    }
    const prior = this.st.details[id];
    const gen = this.gen;
    if (prior?.status !== 'ready') this.setDetail(id, { status: 'loading', order: null, message: null });
    try {
      const order = await this.session.authorized((t) => this.backend.get(t, id));
      if (!this.live(gen)) return;
      if (order.id !== id) throw new Error('mismatched order');
      this.setDetail(id, { status: 'ready', order, message: null });
    } catch (e) {
      if (!this.live(gen)) return;
      if (isDailyError(e) && e.kind === 'not_found') this.setDetail(id, { status: 'missing', order: null, message: HISTORY_MESSAGES.missing });
      else if (prior?.status !== 'ready') this.setDetail(id, { status: 'error', order: null, message: failure(e, HISTORY_MESSAGES.detailOffline) });
    }
  }

  /** A just-confirmed order: show it at once and at the top of a loaded list. */
  remember(order: Order) {
    if (this.disposed) return;
    this.setDetail(order.id, { status: 'ready', order, message: null });
    const l = this.st.list;
    if (l.status === 'ready' && !l.items.some((o) => o.id === order.id)) this.set({ list: { ...l, items: [order, ...l.items] } });
  }

  private setDetail(id: string, d: HistoryState['details'][string]) {
    this.set({ details: { ...this.st.details, [id]: d } });
  }
}
