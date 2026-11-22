'use client';

/**
 * Web sandbox cart (Relay 09) and checkout review (Relay 10).
 *
 *  - Backend: connected when the daily session is connected and a cart API
 *    base exists (NEXT_PUBLIC_RB_CART_API_BASE, else NEXT_PUBLIC_RB_API_BASE);
 *    otherwise the in-memory cart fixture bound to the fixture accounts.
 *    `?cartFault=offline|lost-response|unavailable|conflict|slow` (fixture
 *    only, review) injects one fault.
 *  - One CartController per signed-in account, created on sign-in and
 *    disposed on sign-out or account change: the previous account's cart is
 *    dropped before anything renders for the next one. Cart data is kept in
 *    memory only.
 *  - Relay 10: a CheckoutController lives beside the cart controller and is
 *    disposed with it, so checkout state never outlives the account.
 *    `?checkoutFault=` (fixture only, review) injects one checkout outcome.
 *  - The pre-sign-in cart intent lives in sessionStorage (no credentials) and
 *    is cleared on sign-out.
 *  - Relay 11: OrderPlacement (Place sandbox order) and OrderHistory (Your
 *    orders) are created and disposed with the same account controllers. The
 *    one unconfirmed order attempt per account (quote id, idempotency key,
 *    total; no credentials) is kept in sessionStorage so a reload can recover
 *    it. `?orderFault=` (fixture only, review) injects one order outcome.
 */
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  CartController,
  CheckoutController,
  OrderHistory,
  OrderPlacement,
  isCartFault,
  isCheckoutFault,
  isOrderFault,
  kvAttemptStore,
  selectCartBackend,
  selectCheckoutBackend,
  selectOrdersBackend,
  sessionIntentStore,
  webStorageKV,
  type CartBackend,
  type CartViewState,
  type CheckoutBackend,
  type CheckoutState,
  type HistoryState,
  type IntentStore,
  type OrdersBackend,
  type PlacementState,
} from '@rb-lab/shared';
import { useDailySession } from '../DailySession';

interface CartCtx {
  backend: CartBackend | null;
  ctrl: CartController | null;
  state: CartViewState | null;
  intents: IntentStore;
  /** Relay 10: sandbox checkout review, created and disposed with the cart controller. */
  checkoutBackend: CheckoutBackend | null;
  checkout: CheckoutController | null;
  checkoutState: CheckoutState | null;
  /** Relay 11: sandbox order placement and account order history, scoped like the cart. */
  ordersBackend: OrdersBackend | null;
  placement: OrderPlacement | null;
  placementState: PlacementState | null;
  history: OrderHistory | null;
  historyState: HistoryState | null;
}

const EMPTY: CartCtx = {
  backend: null,
  ctrl: null,
  state: null,
  intents: sessionIntentStore(null),
  checkoutBackend: null,
  checkout: null,
  checkoutState: null,
  ordersBackend: null,
  placement: null,
  placementState: null,
  history: null,
  historyState: null,
};
const Ctx = createContext<CartCtx>(EMPTY);

function storage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const daily = useDailySession();
  const [intents] = useState(() => sessionIntentStore(storage()));
  const backend = useMemo(() => {
    if (!daily) return null;
    const fault = typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('cartFault');
    return selectCartBackend({
      daily: daily.backend,
      cartApiBase: process.env.NEXT_PUBLIC_RB_CART_API_BASE,
      apiBase: process.env.NEXT_PUBLIC_RB_API_BASE,
      fault: isCartFault(fault) ? fault : null,
    });
    // The backend is fixed for the page's lifetime, like the daily backend.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [daily?.backend]);

  const checkoutBackend = useMemo(() => {
    if (!daily) return null;
    const fault = typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('checkoutFault');
    return selectCheckoutBackend({
      daily: daily.backend,
      cart: backend,
      cartApiBase: process.env.NEXT_PUBLIC_RB_CART_API_BASE,
      apiBase: process.env.NEXT_PUBLIC_RB_API_BASE,
      fault: isCheckoutFault(fault) ? fault : null,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [backend]);

  const ordersBackend = useMemo(() => {
    if (!daily) return null;
    const fault = typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('orderFault');
    return selectOrdersBackend({
      daily: daily.backend,
      cart: backend,
      checkout: checkoutBackend,
      cartApiBase: process.env.NEXT_PUBLIC_RB_CART_API_BASE,
      apiBase: process.env.NEXT_PUBLIC_RB_API_BASE,
      fault: isOrderFault(fault) ? fault : null,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkoutBackend]);
  const [attempts] = useState(() => kvAttemptStore(webStorageKV(storage())));

  const status = daily?.state.status;
  const userId = status === 'signedIn' || status === 'expired' ? daily?.state.userId ?? null : null;
  const [ctrl, setCtrl] = useState<CartController | null>(null);
  const [state, setState] = useState<CartViewState | null>(null);
  const [checkout, setCheckout] = useState<CheckoutController | null>(null);
  const [checkoutState, setCheckoutState] = useState<CheckoutState | null>(null);
  const [placement, setPlacement] = useState<OrderPlacement | null>(null);
  const [placementState, setPlacementState] = useState<PlacementState | null>(null);
  const [history, setHistory] = useState<OrderHistory | null>(null);
  const [historyState, setHistoryState] = useState<HistoryState | null>(null);

  const manager = daily?.manager ?? null;
  useEffect(() => {
    if (!manager || !backend || !userId) {
      setCtrl(null);
      setState(null);
      setCheckout(null);
      setCheckoutState(null);
      setPlacement(null);
      setPlacementState(null);
      setHistory(null);
      setHistoryState(null);
      return;
    }
    const c = new CartController(userId, manager, backend);
    const off = c.subscribe(setState);
    // Checkout belongs to this account's cart: it goes away with it on sign-out or account change.
    const co = checkoutBackend ? new CheckoutController(manager, c, checkoutBackend) : null;
    const offCo = co?.subscribe(setCheckoutState);
    // Orders are per account too: placement and history go away with the cart.
    const pl = co && ordersBackend ? new OrderPlacement(manager, c, co, ordersBackend, attempts) : null;
    const offPl = pl?.subscribe(setPlacementState);
    const hi = ordersBackend ? new OrderHistory(manager, ordersBackend) : null;
    const offHi = hi?.subscribe(setHistoryState);
    setCtrl(c);
    setState(c.state);
    setCheckout(co);
    setCheckoutState(co?.state ?? null);
    setPlacement(pl);
    setPlacementState(pl?.state ?? null);
    setHistory(hi);
    setHistoryState(hi?.state ?? null);
    return () => {
      off();
      offCo?.();
      offPl?.();
      offHi?.();
      hi?.dispose();
      pl?.dispose();
      co?.dispose();
      c.dispose();
    };
  }, [manager, backend, checkoutBackend, ordersBackend, attempts, userId]);

  // Open/resume the account's cart once signed in (header count, detail pages).
  useEffect(() => {
    if (ctrl && status === 'signedIn' && ctrl.state.status === 'idle') void ctrl.open();
  }, [ctrl, status]);

  // Sign-out ends the pre-sign-in flow too.
  const prev = useRef(status);
  useEffect(() => {
    if (prev.current === 'signedIn' && status === 'signedOut') intents.clear();
    prev.current = status;
  }, [status, intents]);

  const value = useMemo(
    () => ({ backend, ctrl, state, intents, checkoutBackend, checkout, checkoutState, ordersBackend, placement, placementState, history, historyState }),
    [backend, ctrl, state, intents, checkoutBackend, checkout, checkoutState, ordersBackend, placement, placementState, history, historyState],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useCart = () => useContext(Ctx);
