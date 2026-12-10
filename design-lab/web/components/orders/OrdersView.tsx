'use client';

/**
 * Your orders (Relay 11): this account's sandbox orders, newest first, with
 * cursor pagination. Read from the API each visit and scoped to the signed-in
 * account by the shared OrderHistory.
 */
import { MicrobeLoading } from '../MicrobeLoading';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ORDER_GROUPS, orderGroup, type OrderGroup, PAYMENT_STATE_LABEL, SCALP_REVIEW_ORDER_ID, SCALP_REVIEW_STEPS, formatINR, formatOrderDate, orderHistoryRows, spokenINR, type Order } from '@rb-lab/shared';
import { BackendBadge, useDailySession } from '../DailySession';
import { useCart } from '../cart/CartProvider';
import { OrderRecovery } from './OrderRecovery';

const refTail = (ref: string) => ref.slice(-6);

function rowLabel(o: Order, summary: string, status?: string) {
  return `Order placed ${formatOrderDate(o.created_at)}. ${summary}. Total ${spokenINR(o.total_paise)}. ${status ?? PAYMENT_STATE_LABEL[o.payment_state]}, sandbox. Reference ending ${refTail(o.order_number).split('').join(' ')}.`;
}

export function OrdersView({ kitsOnly = false }: { kitsOnly?: boolean }) {
  const daily = useDailySession();
  const { ordersBackend, history, historyState, scalpReview } = useCart();
  const listRef = useRef<HTMLOListElement>(null);
  const focusFrom = useRef<number | null>(null);
  const signedIn = daily?.state.status === 'signedIn';

  useEffect(() => {
    if (history && signedIn) void history.loadFirst();
  }, [history, signedIn]);

  const list = historyState?.list;
  const [tab, setTab] = useState<OrderGroup>('current');
  const allRows = orderHistoryRows(list?.items ?? [], kitsOnly);
  const counts = Object.fromEntries(ORDER_GROUPS.map((g) => [g.id, allRows.filter((r) => orderGroup(r.order) === g.id).length])) as Record<OrderGroup, number>;
  const rows = kitsOnly ? allRows : allRows.filter((r) => orderGroup(r.order) === tab);
  // After "Show more", move focus to the first newly loaded order.
  useEffect(() => {
    const from = focusFrom.current;
    if (from === null || !list || list.more === 'loading') return;
    focusFrom.current = null;
    const links = listRef.current?.querySelectorAll<HTMLAnchorElement>('a.order-row');
    links?.[from]?.focus();
  }, [list]);

  if (!daily || daily.state.status === 'restoring') return <MicrobeLoading>Checking your session…</MicrobeLoading>;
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
        <Link href={kitsOnly ? '/sign-in?next=%2Faccount%2Ftests' : '/sign-in?next=%2Forders'} className="btn btn-primary">
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <section className="orders-page" aria-labelledby="orders-heading">
      <h2 id="orders-heading" className="sr-only">
        {kitsOnly ? 'Kit orders' : 'Sandbox orders'}
      </h2>
      {!kitsOnly && <><BackendBadge backend={daily.backend} /><OrderRecovery showOrdersLink={false} /></>}
      {!list || list.status === 'idle' || list.status === 'loading' ? (
        <MicrobeLoading size="large">Loading your orders…</MicrobeLoading>
      ) : list.status === 'error' ? (
        <div className="daily-banner" data-tone="danger" role="alert">
          <span>{list.message}</span>
          <button type="button" className="btn btn-secondary btn-small" onClick={() => void history?.loadFirst()}>
            Try again
          </button>
        </div>
      ) : (
        <>
      {!kitsOnly && (
        <div className="orders-tabs" role="tablist" aria-label="Order status">
          {ORDER_GROUPS.map((g) => (
            <button key={g.id} type="button" role="tab" id={`orders-tab-${g.id}`} aria-selected={tab === g.id}
              aria-controls="orders-panel" className="orders-tab" onClick={() => setTab(g.id)}>
              {g.label}<span className="orders-tab-count">{counts[g.id]}</span>
            </button>
          ))}
        </div>
      )}
      <div id="orders-panel" role={kitsOnly ? undefined : 'tabpanel'} aria-labelledby={kitsOnly ? undefined : `orders-tab-${tab}`}>
      {!allRows.length && !list.nextCursor ? (
        <div className="cart-empty orders-empty">
          <p>{kitsOnly ? 'No kit orders to show yet.' : 'You haven’t placed any sandbox orders yet.'}</p>
          <Link href="/tests" className="btn btn-primary">
            Browse tests
          </Link>
        </div>
      ) : !rows.length && !list.nextCursor ? (
        <div className="cart-empty orders-empty"><p>{ORDER_GROUPS.find((g) => g.id === tab)?.empty}</p></div>
      ) : (
        <>
          <p className="daily-muted orders-count" aria-live="polite">
            Showing {rows.length} {kitsOnly ? 'kit ' : ''}{rows.length === 1 ? 'order' : 'orders'}
            {list.nextCursor || kitsOnly ? '' : ' · all orders'}
          </p>
          <ol ref={listRef} className="order-list" aria-label="Your sandbox orders">
            {rows.map(({ order: o, summary }) => {
              const status = scalpReview && o.id === SCALP_REVIEW_ORDER_ID ? SCALP_REVIEW_STEPS[scalpReview.step].title : undefined;
              return (
                <li key={o.id}>
                  <Link href={`/orders/${o.id}${kitsOnly ? '?from=tests' : ''}`} className="order-row" aria-label={rowLabel(o, summary, status)}>
                    <span className="orw-main">
                      <span className="orw-summary">{summary}</span>
                      <span className="orw-date">{formatOrderDate(o.created_at)}</span>
                      <span className="orw-ref">{o.order_number}</span>
                    </span>
                    <span className="orw-side">
                      <span className="orw-total">{formatINR(o.total_paise)}</span>
                      <span className="order-chip">{status ?? PAYMENT_STATE_LABEL[o.payment_state]}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
          {list.more === 'error' ? (
            <div className="daily-banner" data-tone="danger" role="alert">
              <span>{list.message}</span>
              <button
                type="button"
                className="btn btn-secondary btn-small"
                onClick={() => {
                  focusFrom.current = rows.length;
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
                focusFrom.current = rows.length;
                void history?.loadMore();
              }}
            >
              {list.more === 'loading' ? <MicrobeLoading announce={false}>Loading more orders…</MicrobeLoading> : 'Show more orders'}
            </button>
          ) : null}
        </>
      )}
      </div>
        </>
      )}
      {kitsOnly && <Link href="/orders" className="btn btn-secondary">All your orders</Link>}
      <p className="sandbox-note orders-note">
        <strong>Sandbox orders.</strong> These are test records. No live payment is collected and no kit ships.
      </p>
    </section>
  );
}
