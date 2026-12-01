/**
 * Sandbox order placement, shared by web and Android (Relay 11).
 *
 * One OrderPlacement per account, created and disposed with the cart and
 * checkout controllers, so nothing it shows survives sign-out or an account
 * change.
 *
 * Place sandbox order is allowed only for a current, unexpired quote whose
 * cart revision is the confirmed cart revision, with no cart change pending,
 * no request already sending and no unconfirmed earlier attempt. The tap
 * marks the state `sending` synchronously, so a double tap sends nothing
 * extra; the attempt (exact payload + idempotency key) is saved before the
 * request leaves.
 *
 * Outcomes:
 *   - order returned → confirmed (and only then). The attempt is cleared,
 *     the quote is reset and the cart is reloaded from the API (the server
 *     emptied it).
 *   - no answer (offline, timeout, 5xx, session ended) → `unknown`. The
 *     attempt is kept; Check order status resends it exactly. This also
 *     recovers an order the server accepted before the quote expired.
 *   - QUOTE_EXPIRED → the quote is marked expired; refresh, then confirm again.
 *   - QUOTE_REVISION_CONFLICT / QUOTE_NOT_FOUND → the quote is cleared.
 *   - REVISION_CONFLICT → the cart is reloaded and the quote cleared.
 *   Each definite rejection means no order was created; the attempt is
 *   cleared and a fresh explicit confirmation is required.
 * A response is applied only if this controller is live, the session is still
 * the initiating account, and it answers the request currently in flight.
 */
import type { CartController } from '../cart/controller';
import type { CheckoutController } from '../checkout/controller';
import { quoteExpiresInMs } from '../checkout/types';
import { isDailyError, newIdempotencyKey } from '../daily/backend';
import type { SessionManager } from '../daily/session';
import type { AttemptStore, OrderAttempt } from './attempts';
import type { OrdersBackend } from './backend';
import type { Order } from './types';

export type PlaceStatus = 'idle' | 'sending' | 'unknown' | 'confirmed' | 'review' | 'error';

export interface PlacementState {
  /** The attempt store has been read for this account. */
  ready: boolean;
  status: PlaceStatus;
  message: string | null;
  /** The confirmed order (status `confirmed`). */
  order: Order | null;
  /** The unconfirmed attempt for this account, if any. */
  attempt: OrderAttempt | null;
  /** The attempt was found in storage (earlier page load or session), not started on this screen. */
  restored: boolean;
  /** Check order status ended in a definite rejection: the earlier attempt created no order. */
  outcome: 'none' | 'no-order';
}

type Listener = (s: PlacementState) => void;

export const PLACE_MESSAGES = {
  unknown: 'We didn’t hear back about your sandbox order. Check order status sends the same request again, so a second order is never created.',
  sessionEnded: 'Your session ended before we heard back. Sign in again, then check order status. A second order is never created.',
  restored: 'You started a sandbox order earlier and we didn’t confirm it. Check its status before placing another.',
  expired: 'The price expired before the order was placed, so no order was created. Refresh the price, then confirm again.',
  quoteGone: 'That price is no longer valid, so no order was created. Get a new price, then confirm again.',
  cartChanged: 'Your cart changed before the order was placed, so no order was created. Review your cart, get a new price and confirm again.',
  failed: 'We couldn’t place the order, and no order was created. Try again.',
} as const;

export class OrderPlacement {
  private st: PlacementState = { ready: false, status: 'idle', message: null, order: null, attempt: null, restored: false, outcome: 'none' };
  private recovering = false;
  private listeners = new Set<Listener>();
  private inflight: OrderAttempt | null = null;
  private disposed = false;
  private readonly userId: string | null;
  private offCheckout: () => void;

  constructor(
    private readonly session: SessionManager,
    private readonly cart: CartController,
    private readonly checkout: CheckoutController,
    readonly backend: OrdersBackend,
    private readonly store: AttemptStore,
  ) {
    this.userId = session.state.userId;
    // A new current price supersedes an earlier rejection or confirmation.
    this.offCheckout = checkout.subscribe((s) => {
      if (s.quote.status === 'ready' && (this.st.status === 'review' || this.st.status === 'error' || this.st.status === 'confirmed')) {
        this.set({ status: 'idle', message: null, order: null, outcome: 'none' });
      }
    });
    void this.restore();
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
    this.inflight = null;
    this.offCheckout();
    this.listeners.clear();
  }

  private set(patch: Partial<PlacementState>) {
    if (this.disposed) return;
    this.st = { ...this.st, ...patch };
    for (const fn of this.listeners) fn(this.st);
  }

  private async restore() {
    const uid = this.userId;
    const a = uid ? await this.store.load(uid).catch(() => null) : null;
    if (this.disposed) return;
    if (a && a.userId === uid && !this.st.attempt && this.st.status === 'idle') {
      this.set({ ready: true, attempt: a, restored: true, status: 'unknown', message: PLACE_MESSAGES.restored });
    } else {
      this.set({ ready: true });
    }
  }

  /** Why the order can't be placed right now (null = allowed). */
  placeBlocker(now = Date.now()): string | null {
    if (!this.st.ready) return 'Checking for an earlier order attempt…';
    if (this.st.status === 'sending') return 'Placing your sandbox order…';
    if (this.st.attempt) return 'Check the earlier order attempt first.';
    if (this.checkout.state.addressEditor) return 'Finish or close the address form first.';
    const q = this.checkout.state.quote;
    if (q.status === 'expired' || (q.status === 'ready' && q.data && quoteExpiresInMs(q.data, now) <= 0)) return 'This price expired. Refresh it, then confirm.';
    if (q.status !== 'ready' || !q.data) return 'Get a current price first.';
    const c = this.cart.state;
    if (c.op || c.conflict) return 'Finish your cart changes first.';
    if (!c.cart || c.cart.revision !== q.data.cart_revision || !c.cart.items.length) return 'Your cart changed. Get a new price first.';
    if (!this.userId || this.session.state.userId !== this.userId || this.session.state.status !== 'signedIn') return 'Sign in to place the order.';
    return null;
  }

  /** Explicit customer action: create the sandbox order for the reviewed quote. */
  async place(): Promise<void> {
    if (this.placeBlocker()) return;
    const q = this.checkout.state.quote;
    const quote = q.data!;
    const cart = this.cart.state.cart!;
    const attempt: OrderAttempt = {
      v: 1,
      userId: this.userId!,
      key: newIdempotencyKey('rb-order'),
      input: { quote_id: quote.id, quote_revision: quote.revision, payment_method: 'online' },
      totalPaise: quote.total_paise,
      cartId: cart.id,
      cartRevision: cart.revision,
      quoteExpiresAt: quote.expires_at,
      createdAt: Date.now(),
      summary: cart.items.length === 1 ? `${cart.items[0].title} × ${cart.items[0].quantity}` : `${cart.items.length} items`,
    };
    // Synchronous guard: a second tap sees `sending` and does nothing.
    this.set({ status: 'sending', message: null, attempt, restored: false, order: null, outcome: 'none' });
    this.recovering = false;
    await this.store.save(attempt).catch(() => undefined);
    return this.send(attempt);
  }

  /** Resend the unconfirmed attempt exactly (same key and body), e.g. after a lost response or reload. */
  recover(): Promise<void> {
    const a = this.st.attempt;
    if (!a || this.st.status === 'sending' || this.session.state.userId !== a.userId) return Promise.resolve();
    // Keep the explanation on screen while checking (the recovery prompt stays put).
    this.recovering = true;
    this.set({ status: 'sending' });
    return this.send(a);
  }

  /** The confirmation has been shown; leave the checkout ready for a later cart. */
  acknowledge() {
    if (this.st.status === 'confirmed') this.set({ status: 'idle', message: null });
  }

  private async send(a: OrderAttempt): Promise<void> {
    this.inflight = a;
    try {
      const order = await this.session.authorized((t) => this.backend.place(t, a.input, a.key));
      if (this.disposed || this.inflight !== a || this.session.state.userId !== a.userId) return;
      this.inflight = null;
      await this.store.clear(a.userId, a.key).catch(() => undefined);
      if (this.disposed) return;
      this.checkout.resetQuote();
      this.set({ status: 'confirmed', order, attempt: null, restored: false, message: null, outcome: 'none' });
      void this.cart.reload();
    } catch (e) {
      if (this.disposed || this.inflight !== a) return;
      this.inflight = null;
      const kind = isDailyError(e) ? e.kind : 'network';
      const code = isDailyError(e) ? e.code : '';
      if (kind === 'network' || kind === 'unavailable' || kind === 'unauthorized' || kind === 'session_expired') {
        this.set({ status: 'unknown', message: kind === 'unauthorized' || kind === 'session_expired' ? PLACE_MESSAGES.sessionEnded : PLACE_MESSAGES.unknown });
        return;
      }
      // Definite rejection: the server created no order for this attempt.
      await this.store.clear(a.userId, a.key).catch(() => undefined);
      if (this.disposed) return;
      const outcome = this.recovering ? 'no-order' : 'none';
      this.recovering = false;
      if (code === 'QUOTE_EXPIRED') {
        this.checkout.invalidateQuote('expired');
        this.set({ status: 'review', attempt: null, restored: false, outcome, message: PLACE_MESSAGES.expired });
      } else if (code === 'ADDRESS_CHANGED') {
        this.checkout.clearChangedAddress();
        void this.checkout.loadAddresses();
        this.set({ status: 'review', attempt: null, restored: false, outcome, message: 'Your delivery address changed. Choose an address, then request a new price.' });
      } else if (code === 'QUOTE_REVISION_CONFLICT' || code === 'QUOTE_NOT_FOUND') {
        this.checkout.invalidateQuote('stale');
        this.set({ status: 'review', attempt: null, restored: false, outcome, message: PLACE_MESSAGES.quoteGone });
      } else if (code === 'REVISION_CONFLICT') {
        this.set({ status: 'review', attempt: null, restored: false, outcome, message: PLACE_MESSAGES.cartChanged });
        await this.cart.reload();
        this.checkout.invalidateQuote('stale');
      } else if (code === 'ITEM_UNAVAILABLE') {
        this.checkout.invalidateQuote('unavailable');
        this.set({ status: 'idle', attempt: null, restored: false, outcome, message: null });
      } else {
        this.set({ status: 'error', attempt: null, restored: false, outcome, message: PLACE_MESSAGES.failed });
      }
    }
  }
}
