/**
 * In-memory sandbox-cart fixture (Relay 09). Mirrors the observable rules of
 * apps/api/src/cart.ts so the UI can be reviewed without the pilot:
 *
 *  - one cart per account, opened/resumed by POST with an idempotency key
 *  - PUT sets the final quantity 1–10 for a client-chosen line id; one line
 *    per kit or SKU (CART_LINE_CONFLICT otherwise); at most 30 lines
 *  - every change needs the current base_revision (REVISION_CONFLICT)
 *  - unknown, unpublished or unavailable items → 422 ITEM_UNAVAILABLE
 *  - receipts per (account, key): the same request replays its ORIGINAL
 *    snapshot (which may be older than the current cart); a different
 *    request under a reused key → 409 IDEMPOTENCY_CONFLICT
 *
 * Reviewer faults (never reachable from ordinary navigation) exercise
 * offline, a lost response after commit, a service error and a change made on
 * another client. It is NOT connected to any account and is badged as a
 * fixture preview in the UI.
 */
import supplied from '../catalog-fixture.json';
import { JOURNEY_FIXTURE_PRODUCTS, JOURNEY_FIXTURE_TESTS } from '../catalog/journey-fixture';
import { GALLERY_PREVIEW_PRODUCTS, GALLERY_PREVIEW_TESTS } from '../catalog/fixture';
import type { Product, TestType } from '../catalog/types';
import { DailyError } from '../daily/backend';
import { newLineId, type CartBackend } from './backend';
import { MAX_CART_LINES, MAX_LINE_QUANTITY, type Cart, type CartLine, type CartLineInput } from './types';

export const CART_FAULTS = ['none', 'offline', 'lost-response', 'unavailable', 'conflict', 'slow'] as const;
export type CartFault = (typeof CART_FAULTS)[number];
export const isCartFault = (v: unknown): v is CartFault => typeof v === 'string' && (CART_FAULTS as readonly string[]).includes(v);

export interface CartFixtureControls {
  /** Every request fails as if offline. */
  offline: boolean;
  /**
   * One-shot fault for the next WRITE (PUT/DELETE):
   *  lost-response  commits, then the response is lost (ambiguous outcome)
   *  unavailable    rejected with 503 before committing
   *  conflict       another client changes the cart first (revision bump)
   */
  nextWrite: 'none' | 'lost-response' | 'unavailable' | 'conflict';
  /** Simulated latency in ms. */
  latency: number;
}

export interface CartFixture extends CartBackend {
  controls: CartFixtureControls;
  stats: { writesReceived: number; writesCommitted: number; replays: number };
  /** Simulate an edit on another client: bump revision, optionally set a line's quantity. */
  editElsewhere(userId: string, change?: { lineId: string; quantity: number }): Cart | null;
  serverCart(userId: string): Cart | null;
  /** Relay 11: the order transaction empties the confirmed cart and bumps its revision. */
  clearForOrder(userId: string, cartId: string): Cart | null;
}

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

export function createFixtureCart(opts: {
  /** Resolves a fixture access token to its account (throws unauthorized). */
  userIdFor: (accessToken: string) => string;
  fault?: CartFault;
}): CartFixture {
  const fault = opts.fault ?? 'none';
  const controls: CartFixtureControls = {
    offline: fault === 'offline',
    nextWrite: fault === 'lost-response' || fault === 'unavailable' || fault === 'conflict' ? fault : 'none',
    latency: fault === 'slow' ? 1800 : 250,
  };
  const stats = { writesReceived: 0, writesCommitted: 0, replays: 0 };
  const carts = new Map<string, Cart>();
  const receipts = new Map<string, { hash: string; cart: Cart }>();

  const tests: TestType[] = [...(supplied as { tests: TestType[] }).tests, ...GALLERY_PREVIEW_TESTS, ...JOURNEY_FIXTURE_TESTS];
  const products: Product[] = [...(supplied as { products: Product[] }).products, ...GALLERY_PREVIEW_PRODUCTS, ...JOURNEY_FIXTURE_PRODUCTS];

  const wait = () => new Promise((r) => setTimeout(r, controls.latency));
  async function net() {
    await wait();
    if (controls.offline) throw new DailyError('network', 'No connection to the service.');
  }

  function details(input: Pick<CartLineInput, 'kind' | 'subject_id'>): Pick<CartLine, 'title' | 'option_label' | 'unit_price_paise'> {
    if (input.kind === 'test') {
      const t = tests.find((x) => x.id === input.subject_id);
      if (t) return { title: t.title, unit_price_paise: t.price_paise };
    } else {
      for (const p of products) {
        const s = p.skus.find((x) => x.id === input.subject_id);
        if (s && s.available) return { title: p.title, option_label: s.size_label, unit_price_paise: s.price_paise };
      }
    }
    throw new DailyError('validation', 'This item is unavailable.', 422, 'ITEM_UNAVAILABLE');
  }

  function cartOf(userId: string, id?: string): Cart {
    const c = carts.get(userId);
    if (!c || (id && c.id !== id)) throw new DailyError('not_found', 'Cart not found.', 404, 'NOT_FOUND');
    return c;
  }

  /** Receipt check: replay the original snapshot, or reject a changed request under a reused key. */
  function once(userId: string, key: string, hash: string, work: () => Cart): Cart {
    const r = receipts.get(`${userId}|${key}`);
    if (r) {
      if (r.hash !== hash) throw new DailyError('conflict', 'This idempotency key was used for a different request.', 409, 'IDEMPOTENCY_CONFLICT');
      stats.replays += 1;
      return clone(r.cart);
    }
    const result = work();
    receipts.set(`${userId}|${key}`, { hash, cart: clone(result) });
    return clone(result);
  }

  function bump(userId: string, change?: { lineId: string; quantity: number }): Cart | null {
    const c = carts.get(userId);
    if (!c) return null;
    if (change) {
      const l = c.items.find((x) => x.line_id === change.lineId);
      if (l) l.quantity = Math.max(1, Math.min(MAX_LINE_QUANTITY, change.quantity));
    }
    c.revision += 1;
    return clone(c);
  }

  async function write(token: string, key: string, hash: string, work: (userId: string) => Cart): Promise<Cart> {
    await net();
    const userId = opts.userIdFor(token);
    stats.writesReceived += 1;
    const f = controls.nextWrite;
    controls.nextWrite = 'none';
    if (f === 'unavailable') throw new DailyError('unavailable', 'Request temporarily unavailable.', 503, 'UNAVAILABLE');
    if (f === 'conflict') bump(userId);
    const result = once(userId, key, hash, () => {
      const next = work(userId);
      stats.writesCommitted += 1;
      return next;
    });
    if (f === 'lost-response') throw new DailyError('network', 'No connection to the service.');
    return result;
  }

  return {
    mode: 'fixture',
    label: fault === 'none' ? 'in-memory cart fixture' : `in-memory cart fixture · ${fault}`,
    controls,
    stats,
    async open(token, key) {
      await net();
      const userId = opts.userIdFor(token);
      return once(userId, key, 'open', () => {
        if (!carts.has(userId)) carts.set(userId, { id: newLineId(), revision: 1, currency: 'INR', items: [] });
        return carts.get(userId)!;
      });
    },
    async get(token, cartId) {
      await net();
      return clone(cartOf(opts.userIdFor(token), cartId));
    },
    putLine(token, cartId, lineId, input, key) {
      return write(token, key, JSON.stringify(['put', cartId, lineId, input]), (userId) => {
        const c = cartOf(userId, cartId);
        if (c.revision !== input.base_revision) throw new DailyError('conflict', 'Reload the current cart before retrying.', 409, 'REVISION_CONFLICT');
        if (!Number.isInteger(input.quantity) || input.quantity < 1 || input.quantity > MAX_LINE_QUANTITY) {
          throw new DailyError('validation', 'Check the request fields.', 422, 'VALIDATION_FAILED');
        }
        const existing = c.items.find((l) => l.line_id === lineId);
        const others = c.items.filter((l) => l.line_id !== lineId);
        if ((existing && (existing.kind !== input.kind || existing.subject_id !== input.subject_id)) || others.some((l) => l.kind === input.kind && l.subject_id === input.subject_id)) {
          throw new DailyError('conflict', 'Use the existing cart line for this item.', 409, 'CART_LINE_CONFLICT');
        }
        if (others.length >= MAX_CART_LINES) throw new DailyError('validation', 'The cart holds at most 30 distinct items.', 422, 'VALIDATION_FAILED');
        const line: CartLine = { line_id: lineId, kind: input.kind, subject_id: input.subject_id, quantity: input.quantity, ...details(input) };
        if (existing) c.items.splice(c.items.indexOf(existing), 1, line);
        else c.items.push(line);
        c.revision += 1;
        return c;
      });
    },
    removeLine(token, cartId, lineId, baseRevision, key) {
      return write(token, key, JSON.stringify(['remove', cartId, lineId, baseRevision]), (userId) => {
        const c = cartOf(userId, cartId);
        if (c.revision !== baseRevision) throw new DailyError('conflict', 'Reload the current cart before retrying.', 409, 'REVISION_CONFLICT');
        if (!c.items.some((l) => l.line_id === lineId)) throw new DailyError('not_found', 'Cart line not found.', 404, 'NOT_FOUND');
        c.items = c.items.filter((l) => l.line_id !== lineId);
        c.revision += 1;
        return c;
      });
    },
    editElsewhere: bump,
    serverCart: (userId) => (carts.has(userId) ? clone(carts.get(userId)!) : null),
    clearForOrder(userId, cartId) {
      const c = carts.get(userId);
      if (!c || c.id !== cartId) return null;
      c.items = [];
      c.revision += 1;
      return clone(c);
    },
  };
}
