/**
 * Sandbox checkout review state, shared by web and Android (Relay 10).
 *
 * One CheckoutController per CartController (so per account); it is disposed
 * with it on sign-out or account change, discarding every checkout field.
 *
 * Selection = account + cart id + confirmed cart revision + sample address +
 * PIN. Any change to it bumps `version`: the shown quote is cleared and any
 * response still in flight for the old selection is dropped on arrival. A
 * quote is drawn only if it matches the latest selection, the session's
 * account, the confirmed cart revision, and has not expired.
 *
 * Quote requests: a no-response outcome (offline, timeout, 5xx, session
 * ended) keeps the request; Retry resends it EXACTLY with the same
 * idempotency key, so a quote the server already created is replayed, not
 * duplicated. Refresh (after expiry or by choice) is a new request with a new
 * key. REVISION_CONFLICT reloads the cart and discards that request; the
 * customer asks for a new price. ITEM_UNAVAILABLE / EMPTY_CART send the
 * customer back to the cart. Order placement (Relay 11) lives in
 * orders/placement.ts and calls invalidateQuote / resetQuote here.
 */
import type { CartController } from '../cart/controller';
import type { Cart } from '../cart/types';
import { isDailyError, newIdempotencyKey } from '../daily/backend';
import type { SessionManager } from '../daily/session';
import type { CheckoutBackend } from './backend';
import { SAMPLE_DELIVERY_ADDRESS, isValidPin, quoteExpiresInMs, type Quote, type QuoteInput, type Serviceability } from './types';

export type DeliveryStatus = 'idle' | 'checking' | 'serviceable' | 'unsupported' | 'invalid' | 'error';
export type QuoteStatus = 'idle' | 'requesting' | 'unknown' | 'ready' | 'expired' | 'stale' | 'unavailable' | 'empty' | 'error';

export interface PriceChange {
  lineId: string;
  title: string;
  option_label?: string;
  quantity: number;
  estimatePaise: number;
  quotedPaise: number;
}

export interface QuoteView {
  status: QuoteStatus;
  data: Quote | null;
  /** Per-line differences between the cart estimate and the server's price. */
  priceChanges: PriceChange[];
  /** Cart lines the quote was priced from (for line labels). */
  lines: Cart['items'];
  message: string | null;
}

export interface CheckoutState {
  pin: string;
  addressSelected: boolean;
  delivery: { status: DeliveryStatus; service: Serviceability | null; message: string | null };
  quote: QuoteView;
  /** Bumped on every selection change (diagnostics / tests). */
  version: number;
}

interface PendingQuote {
  key: string;
  cartId: string;
  input: QuoteInput;
  version: number;
  userId: string;
  lines: Cart['items'];
}

type Listener = (s: CheckoutState) => void;

const CART_CHANGED = 'Your cart changed, so the price was cleared. Request a new price when you’re ready.';
const IDLE_QUOTE: QuoteView = { status: 'idle', data: null, priceChanges: [], lines: [], message: null };

export class CheckoutController {
  private st: CheckoutState = { pin: '', addressSelected: false, delivery: { status: 'idle', service: null, message: null }, quote: IDLE_QUOTE, version: 0 };
  private listeners = new Set<Listener>();
  private pending: PendingQuote | null = null;
  private disposed = false;
  private seen: { id: string | null; revision: number | null; busy: boolean } = { id: null, revision: null, busy: false };
  private offCart: () => void;

  constructor(
    private readonly session: SessionManager,
    private readonly cart: CartController,
    readonly backend: CheckoutBackend,
  ) {
    const c = cart.state;
    this.seen = { id: c.cart?.id ?? null, revision: c.cart?.revision ?? null, busy: !!c.op };
    this.offCart = cart.subscribe((s) => this.onCart(s.cart, !!s.op));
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
    this.pending = null;
    this.st = { ...this.st, version: this.st.version + 1 };
    this.offCart();
    this.listeners.clear();
  }

  private set(patch: Partial<CheckoutState>) {
    if (this.disposed) return;
    this.st = { ...this.st, ...patch };
    for (const fn of this.listeners) fn(this.st);
  }

  private bump(quote: QuoteView = IDLE_QUOTE) {
    this.pending = null;
    this.set({ version: this.st.version + 1, quote });
  }

  /** Cart revision or pending edit changes invalidate the shown quote and any in-flight response. */
  private onCart(cart: Cart | null, busy: boolean) {
    const id = cart?.id ?? null;
    const revision = cart?.revision ?? null;
    const changed = id !== this.seen.id || revision !== this.seen.revision || (busy && !this.seen.busy);
    this.seen = { id, revision, busy };
    if (!changed) return;
    // Keep the notice through the follow-up notification (op start, then the new revision).
    const notice = this.st.quote.status !== 'idle' || this.st.quote.message === CART_CHANGED;
    this.bump(notice ? { ...IDLE_QUOTE, message: CART_CHANGED } : IDLE_QUOTE);
  }

  /** The customer types a PIN. Any change clears the delivery result and the quote. */
  setPin(raw: string) {
    const pin = raw.replace(/\D/g, '').slice(0, 6);
    if (pin === this.st.pin) return;
    this.set({ pin, addressSelected: pin === SAMPLE_DELIVERY_ADDRESS.postal_code && this.st.addressSelected, delivery: { status: 'idle', service: null, message: null } });
    this.bump();
  }

  /** Choose the labelled sample address (PIN 560001) and check it. */
  selectSampleAddress(): Promise<void> {
    this.set({ pin: SAMPLE_DELIVERY_ADDRESS.postal_code, addressSelected: true, delivery: { status: 'idle', service: null, message: null } });
    this.bump();
    return this.checkDelivery();
  }

  async checkDelivery(): Promise<void> {
    const pin = this.st.pin;
    if (!isValidPin(pin)) {
      this.set({ delivery: { status: 'invalid', service: null, message: 'Enter a 6-digit PIN code that doesn’t start with 0.' } });
      return;
    }
    const cartId = this.cart.state.cart?.id;
    if (!cartId) {
      this.set({ delivery: { status: 'error', service: null, message: 'Your cart is still loading. Try again in a moment.' } });
      return;
    }
    const v = this.st.version;
    this.set({ delivery: { status: 'checking', service: null, message: null } });
    try {
      const service = await this.auth((t) => this.backend.checkServiceability(t, pin, cartId));
      if (v !== this.st.version || pin !== this.st.pin) return; // selection moved on
      this.set({
        delivery: service.serviceable
          ? { status: 'serviceable', service, message: null }
          : { status: 'unsupported', service, message: service.reason ?? 'We can’t deliver to this PIN yet.' },
      });
    } catch (e) {
      if (v !== this.st.version || pin !== this.st.pin) return;
      if (isDailyError(e) && e.kind === 'validation') this.set({ delivery: { status: 'invalid', service: null, message: 'That PIN isn’t valid. Check the six digits.' } });
      else if (isDailyError(e) && (e.kind === 'unauthorized' || e.kind === 'session_expired')) this.set({ delivery: { status: 'error', service: null, message: 'Your session ended. Sign in again to continue.' } });
      else this.set({ delivery: { status: 'error', service: null, message: 'We couldn’t check delivery. Check your connection and try again.' } });
    }
  }

  /** Why a price can't be requested right now (null = allowed). */
  quoteBlocker(): string | null {
    const c = this.cart.state;
    if (!c.cart) return 'Your cart is still loading.';
    if (c.op || c.conflict) return 'Finish your cart changes first.';
    if (!c.cart.items.length) return 'Your cart is empty.';
    if (!this.st.addressSelected) return 'Choose the sample delivery address.';
    if (this.st.delivery.status !== 'serviceable') return 'Check delivery to this PIN first.';
    return null;
  }

  /** New price request for the current confirmed cart revision (new idempotency key). */
  requestQuote(): Promise<void> {
    if (this.quoteBlocker() || this.st.quote.status === 'requesting') return Promise.resolve();
    const cart = this.cart.state.cart!;
    const userId = this.session.state.userId;
    if (!userId) return Promise.resolve();
    this.pending = {
      key: newIdempotencyKey('rb-quote'),
      cartId: cart.id,
      input: { delivery_address_id: SAMPLE_DELIVERY_ADDRESS.id, currency: 'INR', cart_revision: cart.revision },
      version: this.st.version,
      userId,
      lines: cart.items,
    };
    return this.send(this.pending);
  }

  /** Resend the unconfirmed request exactly (same key and body). */
  retryQuote(): Promise<void> {
    if (this.st.quote.status !== 'unknown' || !this.pending) return Promise.resolve();
    return this.send(this.pending);
  }

  /**
   * Relay 11: the order step learned the shown quote can no longer be used.
   * `expired` keeps the breakdown but marks it expired (Refresh price);
   * `stale` clears it so a new price must be requested.
   */
  invalidateQuote(kind: 'expired' | 'stale') {
    const q = this.st.quote;
    if (kind === 'expired' && q.data) {
      this.set({ quote: { ...q, status: 'expired', message: 'This price expired before the order was placed. Refresh it, then confirm again.' } });
    } else {
      this.bump({ ...IDLE_QUOTE, status: 'stale', message: 'That price can’t be used any more. Request a new price, then confirm again.' });
    }
  }

  /** Relay 11: after a confirmed order the reviewed price is spent; start clean for any later cart. */
  resetQuote() {
    this.bump(IDLE_QUOTE);
  }

  /** Check expiry (called by the UI's timer). */
  tick(now = Date.now()) {
    const q = this.st.quote;
    if (q.status === 'ready' && q.data && quoteExpiresInMs(q.data, now) <= 0) {
      this.set({ quote: { ...q, status: 'expired', message: 'This price has expired. Refresh it to see the current total.' } });
    }
  }

  private auth<T>(work: (token: string) => Promise<T>) {
    return this.session.authorized(work);
  }

  private async send(p: PendingQuote): Promise<void> {
    this.set({ quote: { ...IDLE_QUOTE, status: 'requesting' } });
    try {
      const q = await this.auth((t) => this.backend.quote(t, p.cartId, p.input, p.key));
      if (!this.matches(p, q)) {
        if (this.pending === p) this.pending = null;
        return; // a later selection owns the screen; never draw this response
      }
      this.pending = null;
      const priceChanges = this.diff(p.lines, q);
      const expired = quoteExpiresInMs(q) <= 0;
      this.set({
        quote: {
          status: expired ? 'expired' : 'ready',
          data: q,
          priceChanges,
          lines: p.lines,
          message: expired ? 'This price has expired. Refresh it to see the current total.' : null,
        },
      });
    } catch (e) {
      if (p.version !== this.st.version || this.pending !== p) return;
      const kind = isDailyError(e) ? e.kind : 'network';
      const code = isDailyError(e) ? e.code : '';
      if (kind === 'network' || kind === 'unavailable' || kind === 'unauthorized' || kind === 'session_expired') {
        this.set({
          quote: {
            ...IDLE_QUOTE,
            status: 'unknown',
            message:
              kind === 'unauthorized' || kind === 'session_expired'
                ? 'Your session ended before the price arrived. Sign in again, then retry.'
                : 'We didn’t get the price back. Retry sends the same request, so nothing is duplicated.',
          },
        });
        return;
      }
      this.pending = null;
      if (code === 'REVISION_CONFLICT') {
        await this.cart.reload();
        this.set({ quote: { ...IDLE_QUOTE, status: 'stale', message: 'Your cart changed somewhere else. We loaded the latest cart. Request a new price for it.' } });
      } else if (code === 'ITEM_UNAVAILABLE') {
        void this.cart.reload();
        this.set({ quote: { ...IDLE_QUOTE, status: 'unavailable', message: 'An item in your cart is no longer available. Edit your cart to continue.' } });
      } else if (code === 'EMPTY_CART') {
        this.set({ quote: { ...IDLE_QUOTE, status: 'empty', message: 'Your cart is empty. Add an item before checking out.' } });
      } else {
        this.set({ quote: { ...IDLE_QUOTE, status: 'error', message: 'We couldn’t price your cart. Try again.' } });
      }
    }
  }

  /** A response is drawable only for the latest selection, account and confirmed revision. */
  private matches(p: PendingQuote, q: Quote): boolean {
    const cart = this.cart.state.cart;
    return (
      !this.disposed &&
      p.version === this.st.version &&
      this.session.state.userId === p.userId &&
      !!cart &&
      cart.id === p.cartId &&
      cart.revision === p.input.cart_revision &&
      q.cart_revision === p.input.cart_revision &&
      q.currency === 'INR'
    );
  }

  private diff(lines: Cart['items'], q: Quote): PriceChange[] {
    const out: PriceChange[] = [];
    for (const a of q.allocations) {
      if (a.component_key !== 'item') continue;
      const l = lines.find((x) => x.line_id === a.line_id);
      if (!l) continue;
      const estimate = l.unit_price_paise * l.quantity;
      if (estimate !== a.base_paise) out.push({ lineId: l.line_id, title: l.title, option_label: l.option_label, quantity: l.quantity, estimatePaise: estimate, quotedPaise: a.base_paise });
    }
    return out;
  }
}
