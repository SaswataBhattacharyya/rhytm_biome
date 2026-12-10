/**
 * Android sandbox cart (Relay 09) and checkout review (Relay 10; the
 * CheckoutController is created and disposed with the cart controller).
 *
 *  - Backend: connected when the daily backend is connected and a cart API
 *    base exists (EXPO_PUBLIC_RB_CART_API_BASE, else EXPO_PUBLIC_RB_API_BASE;
 *    `adb reverse tcp:3222 tcp:3222` for the separate cart pilot); otherwise
 *    the in-memory cart fixture bound to the fixture accounts. Reviewer tools
 *    can inject one cart fault (fixture only).
 *  - One CartController per account, created when the session has a user and
 *    disposed on sign-out or account change, so the previous account's lines
 *    never render for the next. Cart contents are not persisted on the
 *    device; the server is the source of truth and every open resumes it.
 *  - The pre-sign-in intent is held in memory and cleared on sign-out.
 *  - Relay 11: OrderPlacement (Place sandbox order) and OrderHistory (Your
 *    orders) are created and disposed with the same account controllers. The
 *    one unconfirmed order attempt per account (quote id, idempotency key,
 *    total; no credentials) is kept in the secure store so an app restart can
 *    recover it. Reviewer tools can inject one order fault (fixture only).
 */
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import {
  CartController,
  SCALP_REVIEW_ACCOUNT,
  advanceScalpReview,
  type ScalpReview,
  CheckoutController,
  OrderHistory,
  OrderPlacement,
  kvAttemptStore,
  memoryIntentStore,
  selectCartBackend,
  selectCheckoutBackend,
  selectOrdersBackend,
  type CartBackend,
  type CartFault,
  type CartViewState,
  type CheckoutBackend,
  type CheckoutFault,
  type CheckoutState,
  type HistoryState,
  type IntentStore,
  type OrderFault,
  type OrdersBackend,
  type PlacementState,
} from '@rb-lab/shared';
import { dlog } from '@rb-lab/shared/src/debug/logger';
import { useDaily } from './DailyProvider';
import './previewStores';

interface CartCtx {
  scalpReview: ScalpReview | null;
  scalpReviewAvailable: boolean;
  setScalpReviewEnabled: (enabled: boolean) => void;
  backend: CartBackend | null;
  ctrl: CartController | null;
  state: CartViewState | null;
  intents: IntentStore;
  fault: CartFault;
  setFault: (f: CartFault) => void;
  /** Relay 10: checkout review, created and disposed with the cart controller. */
  checkoutBackend: CheckoutBackend | null;
  checkout: CheckoutController | null;
  checkoutState: CheckoutState | null;
  checkoutFault: CheckoutFault;
  setCheckoutFault: (f: CheckoutFault) => void;
  /** Relay 11: sandbox order placement and account order history, scoped like the cart. */
  ordersBackend: OrdersBackend | null;
  placement: OrderPlacement | null;
  placementState: PlacementState | null;
  history: OrderHistory | null;
  historyState: HistoryState | null;
  orderFault: OrderFault;
  setOrderFault: (f: OrderFault) => void;
}

const Ctx = createContext<CartCtx | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const daily = useDaily();
  const [intents] = useState(() => memoryIntentStore('native'));
  const [fault, setFault] = useState<CartFault>('none');
  const backend = useMemo(
    () =>
      selectCartBackend({
        daily: daily.backend,
        cartApiBase: process.env.EXPO_PUBLIC_RB_CART_API_BASE,
        apiBase: process.env.EXPO_PUBLIC_RB_API_BASE,
        fault,
      }),
    [daily.backend, fault],
  );
  const [checkoutFault, setCheckoutFault] = useState<CheckoutFault>('none');
  const checkoutBackend = useMemo(
    () =>
      selectCheckoutBackend({
        daily: daily.backend,
        cart: backend,
        cartApiBase: process.env.EXPO_PUBLIC_RB_CART_API_BASE,
        apiBase: process.env.EXPO_PUBLIC_RB_API_BASE,
        fault: checkoutFault,
      }),
    [daily.backend, backend, checkoutFault],
  );
  const [orderFault, setOrderFault] = useState<OrderFault>('none');
  const [reviewStep, setReviewStep] = useState<number | null>(null);
  const scalpReviewAvailable = (__DEV__ || process.env.EXPO_PUBLIC_RB_REVIEW_SCENARIOS === '1')
    && process.env.EXPO_PUBLIC_RB_CATALOG_SOURCE !== 'api'
    && daily.backend.mode === 'fixture';
  const scalpReviewEnabled = scalpReviewAvailable && reviewStep !== null;
  const ordersBackend = useMemo(
    () =>
      selectOrdersBackend({
        daily: daily.backend,
        cart: backend,
        checkout: checkoutBackend,
        cartApiBase: process.env.EXPO_PUBLIC_RB_CART_API_BASE,
        apiBase: process.env.EXPO_PUBLIC_RB_API_BASE,
        fault: orderFault,
        scalpReview: scalpReviewEnabled,
      }),
    [daily.backend, backend, checkoutBackend, orderFault, scalpReviewEnabled],
  );
  const kv = daily.kv;
  const attempts = useMemo(() => (kv ? kvAttemptStore(kv) : null), [kv]);
  const status = daily.session.status;
  const userId = status === 'signedIn' || status === 'expired' ? daily.session.userId : null;
  const manager = daily.manager;
  const [ctrl, setCtrl] = useState<CartController | null>(null);
  const [state, setState] = useState<CartViewState | null>(null);
  const [checkout, setCheckout] = useState<CheckoutController | null>(null);
  const [checkoutState, setCheckoutState] = useState<CheckoutState | null>(null);
  const [placement, setPlacement] = useState<OrderPlacement | null>(null);
  const [placementState, setPlacementState] = useState<PlacementState | null>(null);
  const [history, setHistory] = useState<OrderHistory | null>(null);
  const [historyState, setHistoryState] = useState<HistoryState | null>(null);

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
    // Checkout belongs to this account's cart and goes away with it.
    const co = checkoutBackend ? new CheckoutController(manager, c, checkoutBackend) : null;
    const offCo = co?.subscribe(setCheckoutState);
    // Orders are per account too: placement and history go away with the cart.
    const pl = co && ordersBackend && attempts ? new OrderPlacement(manager, c, co, ordersBackend, attempts) : null;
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

  useEffect(() => {
    if (ctrl && status === 'signedIn' && ctrl.state.status === 'idle') void ctrl.open();
  }, [ctrl, status]);

  // Foreground: pick up changes made on the website.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active' && ctrl?.state.cart && !ctrl.state.op) void ctrl.reload();
    });
    return () => sub.remove();
  }, [ctrl]);

  const prev = useRef(status);
  useEffect(() => {
    if (prev.current === 'signedIn' && status === 'signedOut') intents.clear();
    prev.current = status;
  }, [status, intents]);

  const scalpReview = useMemo<ScalpReview | null>(() => {
    if (!scalpReviewEnabled || status !== 'signedIn' || userId !== SCALP_REVIEW_ACCOUNT
      || ordersBackend?.mode !== 'fixture' || reviewStep === null) return null;
    return {
      step: reviewStep,
      advance: (expected) => setReviewStep((current) => advanceScalpReview(current, expected)),
      reset: () => setReviewStep(0),
    };
  }, [scalpReviewEnabled, status, userId, ordersBackend, reviewStep]);

  const value = useMemo(
    () => ({
      scalpReview,
      scalpReviewAvailable,
      setScalpReviewEnabled: (enabled: boolean) => setReviewStep(enabled ? 0 : null),
      backend,
      ctrl,
      state,
      intents,
      fault,
      setFault,
      checkoutBackend,
      checkout,
      checkoutState,
      checkoutFault,
      setCheckoutFault,
      ordersBackend,
      placement,
      placementState,
      history,
      historyState,
      orderFault,
      setOrderFault,
    }),
    [scalpReview, scalpReviewAvailable, backend, ctrl, state, intents, fault, checkoutBackend, checkout, checkoutState, checkoutFault, ordersBackend, placement, placementState, history, historyState, orderFault],
  );
  // Debug log: cart, checkout and payment steps (ids and statuses only).
  const cartOp = state?.op?.change;
  useEffect(() => {
    if (cartOp) dlog.info('cart', cartOp.type === 'put' ? (cartOp.isNew ? 'add' : 'quantity') : 'remove', { lineId: cartOp.lineId, count: cartOp.type === 'put' ? cartOp.quantity : 0 });
  }, [cartOp]);
  useEffect(() => { if (state?.status) dlog.debug('cart', 'status', { status: state.status }); }, [state?.status]);
  useEffect(() => { if (state?.conflict) dlog.warn('cart', 'conflict'); }, [state?.conflict]);
  useEffect(() => { if (placementState?.status) dlog.info('checkout', 'placement', { status: placementState.status }); }, [placementState?.status]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart(): CartCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error('useCart outside CartProvider');
  return v;
}
