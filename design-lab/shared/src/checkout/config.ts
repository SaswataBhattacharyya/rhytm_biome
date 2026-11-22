/**
 * Checkout backend selection (Relay 10): follows the cart backend. A
 * connected cart uses the connected checkout routes on the same API base; the
 * fixture cart gets the checkout fixture (reviewer faults via ?checkoutFault=
 * on web and Reviewer tools on Android).
 */
import type { CartBackend } from '../cart/backend';
import type { CartFixture } from '../cart/fixture';
import type { DailyBackend } from '../daily/backend';
import type { FixtureBackend } from '../daily/fixture';
import type { CheckoutBackend } from './backend';
import { createFixtureCheckout, type CheckoutFault } from './fixture';
import { createHttpCheckout } from './http';

export function selectCheckoutBackend(env: { daily: DailyBackend; cart: CartBackend | null; cartApiBase?: string; apiBase?: string; fault?: CheckoutFault | null }): CheckoutBackend | null {
  if (!env.cart) return null;
  if (env.cart.mode === 'connected') {
    const base = env.cartApiBase || env.apiBase;
    return base ? createHttpCheckout({ apiBase: base }) : null;
  }
  const fx = env.daily as FixtureBackend;
  return createFixtureCheckout({ cart: env.cart as CartFixture, userIdFor: (t) => fx.userIdFor(t), fault: env.fault ?? 'none' });
}
