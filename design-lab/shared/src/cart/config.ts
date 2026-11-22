/**
 * Cart backend selection (Relay 09).
 *
 *  - Daily backend connected + a cart API base → connected sandbox cart.
 *    The cart API base defaults to the daily API base; the host's separate
 *    cart pilot (port 3222) is selected with NEXT_PUBLIC_RB_CART_API_BASE /
 *    EXPO_PUBLIC_RB_CART_API_BASE.
 *  - Daily backend fixture → in-memory cart fixture bound to the fixture
 *    accounts (reviewer faults via ?cartFault= on web, Reviewer tools on
 *    Android).
 *  - Connected sign-in but no cart base → null: Add to cart is not offered.
 */
import type { DailyBackend } from '../daily/backend';
import type { FixtureBackend } from '../daily/fixture';
import type { CartBackend } from './backend';
import { createFixtureCart, type CartFault } from './fixture';
import { createHttpCart } from './http';

export function selectCartBackend(env: { daily: DailyBackend; cartApiBase?: string; apiBase?: string; fault?: CartFault | null }): CartBackend | null {
  if (env.daily.mode === 'connected') {
    const base = env.cartApiBase || env.apiBase;
    return base ? createHttpCart({ apiBase: base }) : null;
  }
  const fx = env.daily as FixtureBackend;
  return createFixtureCart({ userIdFor: (t) => fx.userIdFor(t), fault: env.fault ?? 'none' });
}
