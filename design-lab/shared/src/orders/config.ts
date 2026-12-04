/**
 * Orders backend selection (Relay 11): follows the cart and checkout
 * backends. A connected cart uses the connected order routes on the same API
 * base; the fixture cart + checkout get the orders fixture (reviewer faults via
 * ?orderFault= on web and Reviewer tools on Android).
 */
import type { CartBackend } from '../cart/backend';
import type { CartFixture } from '../cart/fixture';
import type { CheckoutBackend } from '../checkout/backend';
import type { CheckoutFixture } from '../checkout/fixture';
import type { DailyBackend } from '../daily/backend';
import type { FixtureBackend } from '../daily/fixture';
import type { OrdersBackend } from './backend';
import { createFixtureOrders, type OrderFault } from './fixture';
import { createHttpOrders } from './http';

export function selectOrdersBackend(env: {
  daily: DailyBackend;
  cart: CartBackend | null;
  checkout: CheckoutBackend | null;
  cartApiBase?: string;
  apiBase?: string;
  fault?: OrderFault | null;
  scalpReview?: boolean;
}): OrdersBackend | null {
  if (!env.cart || !env.checkout) return null;
  if (env.cart.mode === 'connected') {
    const base = env.cartApiBase || env.apiBase;
    return base ? createHttpOrders({ apiBase: base }) : null;
  }
  if (env.daily.mode !== 'fixture' || env.checkout.mode !== 'fixture') return null;
  const fx = env.daily as FixtureBackend;
  return createFixtureOrders({
    cart: env.cart as CartFixture,
    checkout: env.checkout as CheckoutFixture,
    userIdFor: (t) => fx.userIdFor(t),
    fault: env.fault ?? 'none',
    scalpReview: env.scalpReview,
  });
}
