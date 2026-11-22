/**
 * Per-account cart state shared by web and Android (Relay 09).
 *
 * One CartController exists per signed-in account and is disposed on
 * sign-out or account change, so a previous account's lines can never reach
 * the screen. It holds the server's cart and at most ONE unsettled change:
 *
 *   sending   request in flight → the line shows "Updating…"
 *   unknown   no response (offline, timeout, 5xx, expired session): the
 *             outcome is ambiguous. Retry resends the EXACT request with the
 *             SAME idempotency key, so a commit that already happened is
 *             replayed, never duplicated. Discard reloads the cart instead.
 *
 * Success is reported only after the API confirms the write. A replayed
 * response can be older than the cart on screen; a lower revision never
 * replaces a higher one. On REVISION_CONFLICT / CART_LINE_CONFLICT the
 * controller reloads and offers the change again against the latest cart for
 * the user to confirm (never automatically).
 */
import { DailyError, isDailyError, newIdempotencyKey } from '../daily/backend';
import type { SessionManager } from '../daily/session';
import { newLineId, type CartBackend } from './backend';
import { MAX_LINE_QUANTITY, findLine, type Cart, type CartItemRef, type CartLineInput } from './types';

export type CartChange =
  | { type: 'put'; lineId: string; item: CartItemRef; quantity: number; isNew: boolean }
  | { type: 'remove'; lineId: string; item: CartItemRef };

export interface CartOp {
  change: CartChange;
  baseRevision: number;
  /** Reused verbatim on retry. */
  key: string;
  status: 'sending' | 'unknown';
  message: string | null;
}

export type CartNotice =
  | { kind: 'added' | 'updated' | 'removed'; subjectId: string; lineId: string; title: string; quantity?: number }
  | { kind: 'unavailable' | 'max' | 'error'; subjectId: string; title: string; message: string };

export interface CartConflict {
  change: CartChange;
  message: string;
}

export interface CartViewState {
  status: 'idle' | 'opening' | 'ready' | 'error';
  cart: Cart | null;
  op: CartOp | null;
  conflict: CartConflict | null;
  notice: CartNotice | null;
  /** Load/reload failure (cart unknown). */
  error: string | null;
}

export type CartResult =
  | { ok: true; cart: Cart }
  | { ok: false; reason: 'busy' | 'not_ready' | 'unknown' | 'conflict' | 'unavailable' | 'max' | 'signin' | 'error'; message: string };

type Listener = (s: CartViewState) => void;

const conflictCodes = new Set(['REVISION_CONFLICT', 'CART_LINE_CONFLICT', 'IDEMPOTENCY_CONFLICT']);

export function describeCartError(e: unknown): { reason: Exclude<CartResult, { ok: true }>['reason']; message: string } {
  if (!isDailyError(e)) return { reason: 'unknown', message: 'We couldn’t confirm this change.' };
  if (e.kind === 'network') return { reason: 'unknown', message: 'No connection. We couldn’t confirm this change.' };
  if (e.kind === 'unavailable') return { reason: 'unknown', message: 'The cart service didn’t confirm this change.' };
  if (e.kind === 'unauthorized' || e.kind === 'session_expired') return { reason: 'signin', message: 'Your session ended. Sign in again to finish this change.' };
  if (e.kind === 'conflict' && conflictCodes.has(e.code)) return { reason: 'conflict', message: 'Your cart changed somewhere else. We loaded the latest version.' };
  if (e.code === 'ITEM_UNAVAILABLE') return { reason: 'unavailable', message: 'This item is unavailable right now.' };
  if (e.kind === 'not_found') return { reason: 'conflict', message: 'Your cart changed somewhere else. We loaded the latest version.' };
  return { reason: 'error', message: e.message || 'This change wasn’t accepted.' };
}

export class CartController {
  private st: CartViewState = { status: 'idle', cart: null, op: null, conflict: null, notice: null, error: null };
  private listeners = new Set<Listener>();
  private disposed = false;
  private opening: Promise<CartResult> | null = null;

  constructor(
    readonly userId: string,
    private readonly session: SessionManager,
    readonly backend: CartBackend,
  ) {}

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
    this.listeners.clear();
  }

  private set(patch: Partial<CartViewState>) {
    if (this.disposed) return;
    this.st = { ...this.st, ...patch };
    for (const fn of this.listeners) fn(this.st);
  }

  /** Accept a server snapshot unless it is older than the one on screen. */
  private accept(cart: Cart): Cart {
    const cur = this.st.cart;
    if (!cur || cur.id !== cart.id || cart.revision >= cur.revision) {
      this.set({ cart, status: 'ready', error: null });
      return cart;
    }
    return cur;
  }

  /** The signed-in account must still be the one this controller serves. */
  private auth<T>(work: (token: string) => Promise<T>): Promise<T> {
    if (this.session.state.userId !== this.userId) return Promise.reject(new DailyError('unauthorized', 'Sign in to continue.'));
    return this.session.authorized(work);
  }

  /** Open or resume this account's cart (POST /v1/carts, fresh key per open). */
  open(): Promise<CartResult> {
    if (this.opening) return this.opening;
    this.set({ status: this.st.cart ? this.st.status : 'opening', error: null });
    const key = newIdempotencyKey('rb-cart-open');
    this.opening = this.auth((t) => this.backend.open(t, key))
      .then(async (cart) => {
        // A replayed open can be stale; read the current cart once in that case.
        const cur = this.st.cart;
        const fresh = cur && cur.id === cart.id && cart.revision < cur.revision ? await this.auth((t) => this.backend.get(t, cart.id)) : cart;
        return { ok: true as const, cart: this.accept(fresh) };
      })
      .catch((e: unknown) => {
        const d = describeCartError(e);
        const message = d.reason === 'signin' ? d.message : 'We couldn’t load your cart. Check your connection and try again.';
        this.set({ status: this.st.cart ? 'ready' : 'error', error: message });
        return { ok: false as const, reason: d.reason, message };
      })
      .finally(() => {
        this.opening = null;
      });
    return this.opening;
  }

  /** Re-read the current cart (after a conflict, or on screen focus). */
  async reload(): Promise<CartResult> {
    const id = this.st.cart?.id;
    if (!id) return this.open();
    try {
      // Reload is authoritative: it may legitimately move to any newer revision.
      const cart = await this.auth((t) => this.backend.get(t, id));
      return { ok: true, cart: this.accept(cart) };
    } catch (e) {
      const d = describeCartError(e);
      if (isDailyError(e) && e.kind === 'not_found') return this.open();
      this.set({ error: 'We couldn’t refresh your cart. Try again.' });
      return { ok: false, reason: d.reason, message: d.message };
    }
  }

  private guard(): CartResult | null {
    if (this.st.op) return { ok: false, reason: 'busy', message: 'Wait for the current change to finish.' };
    if (!this.st.cart) return { ok: false, reason: 'not_ready', message: 'Your cart is still loading.' };
    return null;
  }

  /** Add one of an item from a detail page; an existing line goes up by one. */
  add(item: CartItemRef): Promise<CartResult> {
    const g = this.guard();
    if (g) return Promise.resolve(g);
    const existing = findLine(this.st.cart, item);
    if (existing && existing.quantity >= MAX_LINE_QUANTITY) {
      const message = `You can have up to ${MAX_LINE_QUANTITY} of one item in the cart.`;
      this.set({ notice: { kind: 'max', subjectId: existing.subject_id, title: existing.title, message } });
      return Promise.resolve({ ok: false, reason: 'max', message });
    }
    return this.run({
      type: 'put',
      lineId: existing?.line_id ?? newLineId(),
      item: existing ? { kind: existing.kind, subject_id: existing.subject_id, title: existing.title, option_label: existing.option_label } : item,
      quantity: existing ? existing.quantity + 1 : 1,
      isNew: !existing,
    });
  }

  setQuantity(lineId: string, quantity: number): Promise<CartResult> {
    const g = this.guard();
    if (g) return Promise.resolve(g);
    const line = this.st.cart!.items.find((l) => l.line_id === lineId);
    const q = Math.max(1, Math.min(MAX_LINE_QUANTITY, Math.round(quantity)));
    if (!line) return Promise.resolve({ ok: false, reason: 'conflict', message: 'That line is no longer in your cart.' });
    if (line.quantity === q) return Promise.resolve({ ok: true, cart: this.st.cart! });
    return this.run({ type: 'put', lineId, item: { kind: line.kind, subject_id: line.subject_id, title: line.title, option_label: line.option_label }, quantity: q, isNew: false });
  }

  remove(lineId: string): Promise<CartResult> {
    const g = this.guard();
    if (g) return Promise.resolve(g);
    const line = this.st.cart!.items.find((l) => l.line_id === lineId);
    if (!line) return Promise.resolve({ ok: false, reason: 'conflict', message: 'That line is no longer in your cart.' });
    return this.run({ type: 'remove', lineId, item: { kind: line.kind, subject_id: line.subject_id, title: line.title, option_label: line.option_label } });
  }

  /** Resend the unsettled change exactly (same key, route, body and base revision). */
  retry(): Promise<CartResult> {
    const op = this.st.op;
    if (!op || op.status !== 'unknown') return Promise.resolve({ ok: false, reason: 'busy', message: 'Nothing to retry.' });
    return this.send({ ...op, status: 'sending', message: null });
  }

  /** Give up on an unsettled change and show the server's current cart. */
  async discard(): Promise<CartResult> {
    if (this.st.op?.status === 'sending') return { ok: false, reason: 'busy', message: 'Wait for the current change to finish.' };
    this.set({ op: null });
    return this.reload();
  }

  /** After a conflict: apply the same intended result to the latest cart (new key, new base). */
  reapply(): Promise<CartResult> {
    const c = this.st.conflict;
    if (!c) return Promise.resolve({ ok: false, reason: 'busy', message: 'Nothing to apply.' });
    this.set({ conflict: null });
    const g = this.guard();
    if (g) return Promise.resolve(g);
    const latest = findLine(this.st.cart, c.change.item);
    if (c.change.type === 'remove') {
      if (!latest) return Promise.resolve({ ok: true, cart: this.st.cart! });
      return this.run({ type: 'remove', lineId: latest.line_id, item: c.change.item });
    }
    return this.run({ ...c.change, lineId: latest?.line_id ?? c.change.lineId, isNew: !latest });
  }

  dismissConflict() {
    this.set({ conflict: null });
  }

  clearNotice() {
    this.set({ notice: null });
  }

  private run(change: CartChange): Promise<CartResult> {
    return this.send({ change, baseRevision: this.st.cart!.revision, key: newIdempotencyKey('rb-cart'), status: 'sending', message: null });
  }

  private async send(op: CartOp): Promise<CartResult> {
    this.set({ op, notice: null, conflict: null });
    const cartId = this.st.cart!.id;
    const { change } = op;
    try {
      const cart = await this.auth((t) =>
        change.type === 'put'
          ? this.backend.putLine(
              t,
              cartId,
              change.lineId,
              { kind: change.item.kind, subject_id: change.item.subject_id, quantity: change.quantity, base_revision: op.baseRevision } satisfies CartLineInput,
              op.key,
            )
          : this.backend.removeLine(t, cartId, change.lineId, op.baseRevision, op.key),
      );
      if (this.st.op?.key !== op.key) return { ok: true, cart };
      const shown = this.accept(cart);
      const line = shown.items.find((l) => l.line_id === change.lineId);
      this.set({
        op: null,
        notice:
          change.type === 'remove'
            ? { kind: 'removed', subjectId: change.item.subject_id, lineId: change.lineId, title: change.item.title }
            : { kind: change.isNew ? 'added' : 'updated', subjectId: change.item.subject_id, lineId: change.lineId, title: line?.title ?? change.item.title, quantity: line?.quantity ?? change.quantity },
      });
      return { ok: true, cart: shown };
    } catch (e) {
      const d = describeCartError(e);
      if (d.reason === 'unknown' || d.reason === 'signin') {
        this.set({ op: { ...op, status: 'unknown', message: d.message } });
        return { ok: false, reason: d.reason, message: d.message };
      }
      this.set({ op: null });
      if (d.reason === 'conflict') {
        await this.reload();
        this.set({ conflict: { change, message: d.message } });
      } else {
        this.set({ notice: { kind: d.reason === 'unavailable' ? 'unavailable' : 'error', subjectId: change.item.subject_id, title: change.item.title, message: d.message } });
        if (d.reason === 'unavailable') void this.reload();
      }
      return { ok: false, reason: d.reason, message: d.message };
    }
  }
}
