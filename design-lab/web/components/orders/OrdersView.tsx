'use client';

/**
 * Your orders (Relay 11): this account's sandbox orders, newest first, with
 * cursor pagination. Read from the API each visit and scoped to the signed-in
 * account by the shared OrderHistory.
 */
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { PAYMENT_STATE_LABEL, formatINR, formatOrderDate, orderSummary, spokenINR, type Order } from '@rb-lab/shared';
import { BackendBadge, useDailySession } from '../DailySession';
import { useCart } from '../cart/CartProvider';
import { OrderRecovery } from './OrderRecovery';

const refTail = (ref: string) => ref.slice(-6);

function rowLabel(o: Order) {
  return `Order placed ${formatOrderDate(o.created_at)}. ${orderSummary(o)}. Total ${spokenINR(o.total_paise)}. ${PAYMENT_STATE_LABEL[o.payment_state]}, sandbox. Reference ending ${refTail(o.order_number).split('').join(' ')}.`;
}

export function OrdersView() {
  const daily = useDailySession();
  const { ordersBackend, history, historyState } = useCart();
  const listRef = useRef<HTMLOListElement>(null);
  const focusFrom = useRef<number | null>(null);
  const signedIn = daily?.state.status === 'signedIn';

  useEffect(() => {
    document.title = 'Your orders — Rhythm Biome';
  }, []);
  useEffect(() => {
    if (history && signedIn) void history.loadFirst();
  }, [history, signedIn]);

  const list = historyState?.list;
  // After "Show more", move focus to the first newly loaded order.
  useEffect(() => {
    const from = focusFrom.current;
    if (from === null || !list || list.more === 'loading') return;
    focusFrom.current = null;
    const links = listRef.current?.querySelectorAll<HTMLAnchorElement>('a.order-row');
    links?.[from]?.focus();
  }, [list]);

  if (!daily || daily.state.status === 'restoring') return <p className="daily-muted">Checking your session…</p>;
  if (!ordersBackend) {
    return (
      <div className="cart-empty">
        <p>Order history isn’t available in this build.</p>
      </div>
    );
  }
  if (!signedIn) {
    return (
      <div className="cart-empty">
        <p>{daily.state.status === 'expired' ? 'Your session ended. Sign in again to see your orders.' : 'Sign in to see the sandbox orders placed with your account.'}</p>
        <Link href="/sign-in?next=%2Forders" className="btn btn-primary">
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <section className="orders-page" aria-labelledby="orders-heading">
      <h2 id="orders-heading" className="sr-only">
        Sandbox orders
      </h2>
      <BackendBadge backend={daily.backend} />
      <OrderRecovery showOrdersLink={false} />
      {!list || list.status === 'idle' || list.status === 'loading' ? (
        <div className="catalog-skeleton" aria-label="Loading your orders" aria-busy="true">
          <div className="skeleton-row" />
          <div className="skeleton-row" />
        </div>
      ) : list.status === 'error' ? (
        <div className="daily-banner" data-tone="danger" role="alert">
          <span>{list.message}</span>
          <button type="button" className="btn btn-secondary btn-small" onClick={() => void history?.loadFirst()}>
            Try again
          </button>
        </div>
      ) : !list.items.length ? (
        <div className="cart-empty orders-empty">
          <p>You haven’t placed any sandbox orders yet.</p>
          <Link href="/tests" className="btn btn-primary">
            Browse tests
          </Link>
        </div>
      ) : (
        <>
          <p className="daily-muted orders-count" aria-live="polite">
            Showing {list.items.length} {list.items.length === 1 ? 'order' : 'orders'}
            {list.nextCursor ? '' : ' · all orders'}
          </p>
          <ol ref={listRef} className="order-list" aria-label="Your sandbox orders">
            {list.items.map((o) => (
              <li key={o.id}>
                <Link href={`/orders/${o.id}`} className="order-row" aria-label={rowLabel(o)}>
                  <span className="orw-main">
                    <span className="orw-summary">{orderSummary(o)}</span>
                    <span className="orw-date">{formatOrderDate(o.created_at)}</span>
                    <span className="orw-ref">{o.order_number}</span>
                  </span>
                  <span className="orw-side">
                    <span className="orw-total">{formatINR(o.total_paise)}</span>
                    <span className="order-chip">{PAYMENT_STATE_LABEL[o.payment_state]}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
          {list.more === 'error' ? (
            <div className="daily-banner" data-tone="danger" role="alert">
              <span>{list.message}</span>
              <button
                type="button"
                className="btn btn-secondary btn-small"
                onClick={() => {
                  focusFrom.current = list.items.length;
                  void history?.loadMore();
                }}
              >
                Try again
              </button>
            </div>
          ) : list.nextCursor ? (
            <button
              type="button"
              className="btn btn-secondary orders-more"
              aria-disabled={list.more === 'loading' || undefined}
              onClick={() => {
                if (list.more === 'loading') return;
                focusFrom.current = list.items.length;
                void history?.loadMore();
              }}
            >
              {list.more === 'loading' ? 'Loading more orders…' : 'Show more orders'}
            </button>
          ) : null}
        </>
      )}
      <p className="sandbox-note orders-note">
        <strong>Sandbox orders.</strong> These are test records. Payment is pending, nothing was charged and no kit ships.
      </p>
    </section>
  );
}
