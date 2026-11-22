/**
 * Checkout fixture (Relay 10). Mirrors the observable rules of the sandbox
 * checkout routes in apps/api/src/cart.ts and the API README:
 *
 *  - serviceability: malformed PIN → 422 VALIDATION_FAILED; sample PIN 560001
 *    → serviceable, ETA 3 days; any other valid PIN → serviceable:false with
 *    the API's reason; unknown cart id → 404
 *  - quote: REVISION_CONFLICT when cart_revision ≠ current; unknown address →
 *    404; EMPTY_CART; ITEM_UNAVAILABLE; per-line allocations at the current
 *    published price; shipping 9900 paise; zero taxes and discounts; no
 *    payment methods; expires 15 minutes after creation
 *  - receipts: the same key + body replays the ORIGINAL quote (even if it has
 *    since expired or the cart changed); a changed body under that key → 409
 *
 * Reviewer faults (fixture only):
 *   offline        every checkout request fails as if offline
 *   check-offline  the first delivery check fails (no connection); a retry works
 *   lost-response  the next quote commits, then its response is lost
 *   unavailable    the next request fails with 503 (retryable)
 *   expired        quotes expire 20 seconds after creation
 *   price-change   the first line's current price is ₹50 higher than the cart estimate
 *   item-unavailable  the next quote fails with ITEM_UNAVAILABLE
 *   stale          another client changes the cart just before the next quote
 *   slow           2 s latency
 */
import { DailyError } from '../daily/backend';
import { newLineId } from '../cart/backend';
import type { CartFixture } from '../cart/fixture';
import type { CheckoutBackend } from './backend';
import { SAMPLE_DELIVERY_ADDRESS, isValidPin, type Quote, type QuoteInput, type Serviceability } from './types';

export const CHECKOUT_FAULTS = ['none', 'offline', 'check-offline', 'lost-response', 'unavailable', 'expired', 'price-change', 'item-unavailable', 'stale', 'slow'] as const;
export type CheckoutFault = (typeof CHECKOUT_FAULTS)[number];
export const isCheckoutFault = (v: unknown): v is CheckoutFault => typeof v === 'string' && (CHECKOUT_FAULTS as readonly string[]).includes(v);

export const SAMPLE_SHIPPING_PAISE = 9900;
export const QUOTE_TTL_MS = 15 * 60_000;
export const UNSUPPORTED_PIN_REASON = 'This synthetic preview only supports the sample delivery PIN.';

export interface CheckoutFixtureControls {
  offline: boolean;
  /** One-shot fault for the next quote. */
  nextQuote: 'none' | 'lost-response' | 'unavailable' | 'item-unavailable' | 'stale';
  /** One-shot connection failure for the next serviceability check. */
  nextCheck: 'none' | 'network';
  priceChange: boolean;
  ttlMs: number;
  latency: number;
}

export interface IssuedQuote {
  userId: string;
  cartId: string;
  quote: Quote;
}

export interface CheckoutFixture extends CheckoutBackend {
  controls: CheckoutFixtureControls;
  stats: { quotesCreated: number; replays: number; checks: number };
  /** Relay 11: the quote the server issued to this account (what the order fixture validates against). */
  issuedQuote(userId: string, quoteId: string): IssuedQuote | null;
}

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

export function createFixtureCheckout(opts: { cart: CartFixture; userIdFor: (token: string) => string; fault?: CheckoutFault }): CheckoutFixture {
  const f = opts.fault ?? 'none';
  const controls: CheckoutFixtureControls = {
    offline: f === 'offline',
    nextQuote: f === 'lost-response' || f === 'item-unavailable' || f === 'stale' ? f : f === 'unavailable' ? 'unavailable' : 'none',
    nextCheck: f === 'check-offline' ? 'network' : 'none',
    priceChange: f === 'price-change',
    ttlMs: f === 'expired' ? 20_000 : QUOTE_TTL_MS,
    latency: f === 'slow' ? 2000 : 300,
  };
  const stats = { quotesCreated: 0, replays: 0, checks: 0 };
  const receipts = new Map<string, { hash: string; quote: Quote }>();
  const issued = new Map<string, IssuedQuote>();
  const wait = () => new Promise((r) => setTimeout(r, controls.latency));
  async function net() {
    await wait();
    if (controls.offline) throw new DailyError('network', 'No connection to the service.');
  }

  return {
    mode: 'fixture',
    label: f === 'none' ? 'checkout fixture' : `checkout fixture · ${f}`,
    controls,
    stats,
    issuedQuote(userId, quoteId) {
      const q = issued.get(quoteId);
      return q && q.userId === userId ? clone(q) : null;
    },
    async checkServiceability(token, postalCode, cartId): Promise<Serviceability> {
      await net();
      opts.userIdFor(token);
      if (controls.nextCheck === 'network') {
        controls.nextCheck = 'none';
        throw new DailyError('network', 'No connection to the service.');
      }
      if (!isValidPin(postalCode)) throw new DailyError('validation', 'Check the request fields.', 422, 'VALIDATION_FAILED');
      await opts.cart.get(token, cartId); // 404 for an unknown cart, like the API
      stats.checks += 1;
      const serviceable = postalCode === SAMPLE_DELIVERY_ADDRESS.postal_code;
      return { serviceable, cod_eligible: false, eta_days: serviceable ? 3 : null, reason: serviceable ? null : UNSUPPORTED_PIN_REASON };
    },
    async quote(token, cartId, input: QuoteInput, key): Promise<Quote> {
      await net();
      const userId = opts.userIdFor(token);
      const hash = JSON.stringify([cartId, input]);
      const prior = receipts.get(`${userId}|${key}`);
      if (prior) {
        if (prior.hash !== hash) throw new DailyError('conflict', 'This idempotency key was used for a different request.', 409, 'IDEMPOTENCY_CONFLICT');
        stats.replays += 1;
        return clone(prior.quote);
      }
      const fault = controls.nextQuote;
      controls.nextQuote = 'none';
      if (fault === 'unavailable') throw new DailyError('unavailable', 'Request temporarily unavailable.', 503, 'UNAVAILABLE');
      if (fault === 'stale') opts.cart.editElsewhere(userId);
      const cart = await opts.cart.get(token, cartId);
      if (cart.revision !== input.cart_revision) throw new DailyError('conflict', 'Reload the current cart before retrying.', 409, 'REVISION_CONFLICT');
      if (input.delivery_address_id !== SAMPLE_DELIVERY_ADDRESS.id) throw new DailyError('not_found', 'Sample delivery address not found.', 404, 'NOT_FOUND');
      if (!cart.items.length) throw new DailyError('validation', 'Add an item before requesting a quote.', 422, 'EMPTY_CART');
      if (fault === 'item-unavailable') throw new DailyError('validation', 'This item is unavailable.', 422, 'ITEM_UNAVAILABLE');
      const allocations = cart.items.map((line, i) => {
        const unit = line.unit_price_paise + (controls.priceChange && i === 0 ? 5000 : 0);
        const amount = unit * line.quantity;
        return { line_id: line.line_id, component_key: 'item', base_paise: amount, discount_paise: 0, tax_paise: 0, final_paise: amount, promotion_refs: [] };
      });
      const subtotal = allocations.reduce((n, a) => n + a.final_paise, 0);
      const quote: Quote = {
        id: newLineId(),
        cart_revision: cart.revision,
        revision: 1,
        currency: 'INR',
        subtotal_paise: subtotal,
        discount_paise: 0,
        tax_paise: 0,
        shipping_paise: SAMPLE_SHIPPING_PAISE,
        total_paise: subtotal + SAMPLE_SHIPPING_PAISE,
        expires_at: new Date(Date.now() + controls.ttlMs).toISOString(),
        allocations,
        eligible_methods: [],
        coupon_messages: [],
      };
      receipts.set(`${userId}|${key}`, { hash, quote: clone(quote) });
      issued.set(quote.id, { userId, cartId, quote: clone(quote) });
      stats.quotesCreated += 1;
      if (fault === 'lost-response') throw new DailyError('network', 'No connection to the service.');
      return quote;
    },
  };
}
