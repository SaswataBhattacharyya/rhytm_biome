/**
 * In-memory sandbox orders (Relay 11) that follow apps/api "Sandbox orders"
 * and OrderController, bound to the cart and checkout fixtures so the whole
 * cart → quote → order path runs without the local API:
 *
 *   - POST validates in the API's order: idempotency receipt (replay, or
 *     IDEMPOTENCY_CONFLICT for a changed body) → quote issued to this account
 *     (404 QUOTE_NOT_FOUND) → quote revision (409 QUOTE_REVISION_CONFLICT) →
 *     an order already accepted for this quote is returned, even after expiry
 *     → expiry (409 QUOTE_EXPIRED) → cart revision and non-empty (409
 *     REVISION_CONFLICT). It freezes the quote's line amounts and total,
 *     empties the cart and bumps its revision in the same step.
 *   - Orders created at checkout start with pending payment and sandbox-only
 *     fulfillment. History is per account, newest first, cursor-paged.
 *
 * Reviewer faults (fixture only):
 *   lost-response    the next order commits, then its response is lost
 *   unavailable      the next order request fails with 503 before it commits
 *   stale            another client changes the cart just before the next order
 *   quote-expired    the server treats the next order's quote as expired
 *   slow             2 s latency
 *   history-offline  the next history or order read fails (no connection)
 *   history-many     each account starts with 23 labelled synthetic past orders
 */
import type { CartFixture } from '../cart/fixture';
import { newLineId } from '../cart/backend';
import type { CheckoutFixture } from '../checkout/fixture';
import { DailyError } from '../daily/backend';
import { SCALP_REVIEW_ACCOUNT, seedScalpReviewOrder } from './scalp-review';
import type { OrdersBackend } from './backend';
import type { Order, OrderInput, OrderLine, OrderPage } from './types';

export const ORDER_FAULTS = ['none', 'lost-response', 'unavailable', 'stale', 'quote-expired', 'slow', 'history-offline', 'history-many'] as const;
export type OrderFault = (typeof ORDER_FAULTS)[number];
export const isOrderFault = (v: unknown): v is OrderFault => typeof v === 'string' && (ORDER_FAULTS as readonly string[]).includes(v);

export interface OrdersFixtureControls {
  /** One-shot fault for the next order request. */
  nextPlace: 'none' | 'lost-response' | 'unavailable' | 'stale' | 'quote-expired';
  /** One-shot connection failure for the next history/detail read. */
  nextRead: 'none' | 'network';
  offline: boolean;
  latency: number;
}

export interface OrdersFixture extends OrdersBackend {
  controls: OrdersFixtureControls;
  stats: { ordersCreated: number; replays: number; reads: number };
  /** Test helper: this account's stored orders, newest first. */
  serverOrders(userId: string): Order[];
}

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const SEED_COUNT = 23;

function seedOrders(): Order[] {
  // Labelled synthetic history for pagination review; not derived from any real record.
  const base = Date.parse('2026-11-20T10:00:00Z');
  const out: Order[] = [];
  for (let i = 0; i < SEED_COUNT; i++) {
    const id = newLineId();
    const items: OrderLine[] =
      i % 3 === 0
        ? [
            { line_id: newLineId(), kind: 'test', title: 'Gut microbiome kit', quantity: 1, final_paise: 249900 },
            { line_id: newLineId(), kind: 'sku', title: 'Sample storage pouch', option_label: 'Small', quantity: 2, final_paise: 39800 },
          ]
        : [{ line_id: newLineId(), kind: 'test', title: 'Gut microbiome kit', quantity: 1 + (i % 2), final_paise: 249900 * (1 + (i % 2)) }];
    const total = items.reduce((n, l) => n + l.final_paise, 0) + 9900;
    out.push({
      id,
      order_number: 'SB-' + id.toUpperCase(),
      created_at: new Date(base - i * 26 * 3600_000).toISOString(),
      total_paise: total,
      currency: 'INR',
      payment_state: 'pending',
      fulfillment_state: 'sandbox_only',
      revision: 1,
      items,
    });
  }
  return out;
}

export function createFixtureOrders(opts: { cart: CartFixture; checkout: CheckoutFixture; userIdFor: (token: string) => string; fault?: OrderFault; scalpReview?: boolean }): OrdersFixture {
  const f = opts.fault ?? 'none';
  const controls: OrdersFixtureControls = {
    nextPlace: f === 'lost-response' || f === 'unavailable' || f === 'stale' || f === 'quote-expired' ? f : 'none',
    nextRead: f === 'history-offline' ? 'network' : 'none',
    offline: false,
    latency: f === 'slow' ? 2000 : 300,
  };
  const stats = { ordersCreated: 0, replays: 0, reads: 0 };
  const orders = new Map<string, Order[]>();
  if (opts.scalpReview) orders.set(SCALP_REVIEW_ACCOUNT, [seedScalpReviewOrder()]);
  const byQuote = new Map<string, Order>();
  const receipts = new Map<string, { hash: string; order: Order }>();
  const seeded = new Set<string>();

  const wait = () => new Promise((r) => setTimeout(r, controls.latency));
  async function net() {
    await wait();
    if (controls.offline) throw new DailyError('network', 'No connection to the service.');
  }
  function listOf(userId: string): Order[] {
    if (f === 'history-many' && !seeded.has(userId)) {
      seeded.add(userId);
      orders.set(userId, [...(orders.get(userId) ?? []), ...seedOrders()]);
    }
    if (!orders.has(userId)) orders.set(userId, []);
    return orders.get(userId)!;
  }
  function read() {
    stats.reads += 1;
    if (controls.nextRead === 'network') {
      controls.nextRead = 'none';
      throw new DailyError('network', 'No connection to the service.');
    }
  }

  return {
    mode: 'fixture',
    label: f === 'none' ? 'orders fixture' : `orders fixture · ${f}`,
    controls,
    stats,
    serverOrders: (userId) => clone(listOf(userId)),

    async place(token, input: OrderInput, key): Promise<Order> {
      await net();
      const userId = opts.userIdFor(token);
      if (input.payment_method !== 'online') throw new DailyError('validation', 'Check the request fields.', 422, 'VALIDATION_FAILED');
      const hash = JSON.stringify([input.quote_id, input.quote_revision, input.payment_method]);
      const prior = receipts.get(`${userId}|${key}`);
      if (prior) {
        if (prior.hash !== hash) throw new DailyError('conflict', 'This idempotency key was used for a different request.', 409, 'IDEMPOTENCY_CONFLICT');
        stats.replays += 1;
        return clone(prior.order);
      }
      const fault = controls.nextPlace;
      controls.nextPlace = 'none';
      if (fault === 'unavailable') throw new DailyError('unavailable', 'Request temporarily unavailable.', 503, 'UNAVAILABLE');

      const issued = opts.checkout.issuedQuote(userId, input.quote_id);
      if (!issued) throw new DailyError('not_found', 'Request a new checkout quote.', 404, 'QUOTE_NOT_FOUND');
      const { quote, cartId } = issued;
      if (input.quote_revision !== quote.revision) throw new DailyError('conflict', 'Review a new checkout quote.', 409, 'QUOTE_REVISION_CONFLICT');
      const accepted = byQuote.get(`${userId}|${quote.id}`);
      if (accepted) {
        receipts.set(`${userId}|${key}`, { hash, order: clone(accepted) });
        stats.replays += 1;
        return clone(accepted);
      }
      if (fault === 'quote-expired' || Date.parse(quote.expires_at) <= Date.now()) {
        throw new DailyError('conflict', 'Request a new price before placing the order.', 409, 'QUOTE_EXPIRED');
      }
      if (fault === 'stale') opts.cart.editElsewhere(userId);
      const cart = opts.cart.serverCart(userId);
      if (!cart || cart.id !== cartId || cart.revision !== quote.cart_revision || !cart.items.length) {
        throw new DailyError('conflict', 'Review the latest cart before placing the order.', 409, 'REVISION_CONFLICT');
      }

      const id = newLineId();
      const items: OrderLine[] = cart.items.map(({ line_id, kind, title, option_label, quantity }) => {
        const a = quote.allocations.find((x) => x.line_id === line_id);
        if (!a) throw new DailyError('unavailable', 'Request temporarily unavailable.', 500, 'UNAVAILABLE');
        return { line_id, kind, title, ...(option_label ? { option_label } : {}), quantity, final_paise: a.final_paise };
      });
      const order: Order = {
        id,
        // Short, readable reference; the preview only places an order after its test payment.
        order_number: 'RB-' + id.replace(/[^0-9a-f]/gi, '').slice(-8).toUpperCase(),
        created_at: new Date().toISOString(),
        total_paise: quote.total_paise,
        currency: quote.currency,
        payment_state: 'paid',
        fulfillment_state: 'sandbox_only',
        revision: 1,
        items,
      };
      listOf(userId).unshift(order);
      byQuote.set(`${userId}|${quote.id}`, clone(order));
      receipts.set(`${userId}|${key}`, { hash, order: clone(order) });
      opts.cart.clearForOrder(userId, cartId);
      stats.ordersCreated += 1;
      if (fault === 'lost-response') throw new DailyError('network', 'No connection to the service.');
      return clone(order);
    },

    async list(token, { limit, cursor }): Promise<OrderPage> {
      await net();
      const userId = opts.userIdFor(token);
      read();
      const all = listOf(userId);
      let start = 0;
      if (cursor) {
        const i = all.findIndex((o) => o.id === cursor);
        if (i < 0) throw new DailyError('validation', 'Invalid order history cursor.', 422, 'VALIDATION_FAILED');
        start = i + 1;
      }
      const data = all.slice(start, start + limit);
      const next_cursor = start + limit < all.length ? data[data.length - 1].id : null;
      return { data: clone(data), next_cursor };
    },

    async get(token, id): Promise<Order> {
      await net();
      const userId = opts.userIdFor(token);
      read();
      const o = listOf(userId).find((x) => x.id === id);
      if (!o) throw new DailyError('not_found', 'Order not found.', 404, 'NOT_FOUND');
      return clone(o);
    },
  };
}
