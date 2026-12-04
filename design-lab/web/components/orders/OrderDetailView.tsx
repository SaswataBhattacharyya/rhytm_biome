'use client';

/**
 * Sandbox order detail and confirmation (Relay 11). `placed` marks the
 * confirmation visit straight after Place sandbox order; the same page reopens
 * any order of this account from Your orders or a link. Amounts are the
 * order's frozen values from the API.
 */
import { MicrobeLoading } from '../MicrobeLoading';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { PAYMENT_STATE_LABEL, SCALP_REVIEW_ORDER_ID, formatINR, formatOrderDate, fulfillmentLabel, orderItemCount, spokenINR } from '@rb-lab/shared';
import { useDailySession } from '../DailySession';
import { ScalpReviewPanel } from './ScalpReviewPanel';
import { TestPaymentPanel } from './TestPaymentPanel';
import { useCart } from '../cart/CartProvider';

export function OrderDetailView({ id, placed = false, fromTests = false }: { id: string; placed?: boolean; fromTests?: boolean }) {
  const daily = useDailySession();
  const { ordersBackend, history, historyState, scalpReview } = useCart();
  const confirmRef = useRef<HTMLDivElement>(null);
  const signedIn = daily?.state.status === 'signedIn';
  const d = historyState?.details[id];

  useEffect(() => {
    document.title = `${placed ? 'Sandbox order placed' : 'Order details'} — Rhythm Biome`;
  }, [placed]);
  useEffect(() => {
    if (history && signedIn) void history.open(id);
  }, [history, signedIn, id]);
  useEffect(() => {
    if (placed && d?.status === 'ready') confirmRef.current?.focus();
  }, [placed, d?.status]);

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
        <p>{daily.state.status === 'expired' ? 'Your session ended. Sign in again to see this order.' : 'Sign in to see this order.'}</p>
        <Link href={`/sign-in?next=${encodeURIComponent(`/orders/${id}${fromTests ? '?from=tests' : ''}`)}`} className="btn btn-primary">
          Sign in
        </Link>
      </div>
    );
  }
  if (!d || d.status === 'loading') {
    return (
      <MicrobeLoading size="large">Loading this order…</MicrobeLoading>
    );
  }
  if (d.status === 'missing') {
    return (
      <div className="cart-empty" role="alert">
        <p>{d.message}</p>
      </div>
    );
  }
  if (d.status === 'error' || !d.order) {
    return (
      <div className="daily-banner" data-tone="danger" role="alert">
        <span>{d.message}</span>
        <button type="button" className="btn btn-secondary btn-small" onClick={() => void history?.open(id)}>
          Try again
        </button>
      </div>
    );
  }
  const o = d.order;
  const n = orderItemCount(o);
  const review = o.id === SCALP_REVIEW_ORDER_ID ? scalpReview : null;
  return (
    <article className="order-detail">
      {placed ? (
        <div ref={confirmRef} tabIndex={-1} className="order-confirm" role="status">
          <p className="oc-title">
            <span aria-hidden="true">✓ </span>Your sandbox order is recorded
          </p>
          <p>This is a test order. No money will be charged and no kit will ship.</p>
        </div>
      ) : null}
      {review && <ScalpReviewPanel review={review} />}
      <dl className="order-meta">
        <div>
          <dt>Order reference</dt>
          <dd className="om-ref">{o.order_number}</dd>
        </div>
        <div>
          <dt>Placed</dt>
          <dd>{formatOrderDate(o.created_at)}</dd>
        </div>
        {ordersBackend.mode === 'connected' ? <TestPaymentPanel key={`${daily.state.userId}:${id}`} id={id} /> : (
          <div>
            <dt>Payment</dt>
            <dd><span className="order-chip">{PAYMENT_STATE_LABEL[o.payment_state]}</span></dd>
          </div>
        )}
        <div>
          <dt>Delivery</dt>
          <dd>{review ? (review.step === 0 ? 'On its way' : 'Delivered') : fulfillmentLabel(o.fulfillment_state)}</dd>
        </div>
      </dl>
      <h2 id="order-items-title" className="order-items-title">
        Items <span className="daily-muted">({n} {n === 1 ? 'item' : 'items'})</span>
      </h2>
      <ul className="order-items">
        {o.items.map((l) => (
          <li key={l.line_id}>
            <span className="oi-title">
              {l.title}
              {l.option_label ? <span className="ci-option"> · {l.option_label}</span> : null}
            </span>
            <span className="oi-qty">× {l.quantity}</span>
            <span className="oi-amount" aria-label={spokenINR(l.final_paise)}>
              {formatINR(l.final_paise)}
            </span>
          </li>
        ))}
      </ul>
      <p className="order-total">
        <span>Total</span> <strong aria-label={`Total ${spokenINR(o.total_paise)}`}>{formatINR(o.total_paise)}</strong>
      </p>
      <p className="daily-muted">The total includes sandbox delivery. Amounts were fixed when the order was placed.</p>
      <div className="cart-actions">
        <Link href="/orders" className="btn btn-secondary">
          All your orders
        </Link>
        <Link href="/tests" className="btn btn-quiet">
          Continue shopping
        </Link>
      </div>
    </article>
  );
}
