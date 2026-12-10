'use client';

/**
 * Unconfirmed sandbox order prompt and confirmation hand-off (Relay 11).
 * Mounted on checkout and Your orders: whenever the API returns an order
 * (a first tap or a status check) this opens its confirmation page, with
 * replace so Back doesn't return to a spent checkout.
 * Shown on checkout and Your
 * orders while this account has an attempt whose outcome we never heard —
 * after a lost response, a reload, or a session that ended mid-request.
 * Check order status resends the same request (same key and payload), so the
 * server returns the order it accepted or a definite "no order", never a
 * second order.
 */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { formatINR, spokenINR } from '@rb-lab/shared';
import { useCart } from '../cart/CartProvider';

const timeOf = (ms: number) => new Date(ms).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });

export function OrderRecovery({ showOrdersLink = true }: { showOrdersLink?: boolean }) {
  const { placement, placementState: p, history } = useCart();
  const router = useRouter();
  const ref = useRef<HTMLDivElement>(null);
  const placed = p?.status === 'confirmed' ? p.order : null;
  // Confirmation only after the API returned the order.
  useEffect(() => {
    if (!placed) return;
    history?.remember(placed);
    placement?.acknowledge();
    router.replace(`/orders/${placed.id}?placed=1`);
  }, [placed, history, placement, router]);
  const a = p?.attempt ?? null;
  const visible = !!a && (p?.status === 'unknown' || (p?.status === 'sending' && !!p.message));
  const checking = p?.status === 'sending';
  // Bring keyboard and screen-reader focus to the prompt when it first appears.
  useEffect(() => {
    if (visible && p?.status === 'unknown') ref.current?.focus();
  }, [visible, p?.status, p?.message]);
  if (!visible && p?.outcome === 'no-order') {
    // Check order status settled it: the earlier attempt created no order.
    return (
      <div className="order-recovery" data-tone="info" role="status" aria-labelledby="order-recovery-title">
        <div className="orc-text">
          <p id="order-recovery-title" className="orc-title">
            No order was created
          </p>
          <p>{p.message}</p>
        </div>
        {showOrdersLink ? (
          <div className="orc-actions">
            <Link href="/orders" className="btn btn-quiet btn-small">
              Your orders
            </Link>
          </div>
        ) : null}
      </div>
    );
  }
  if (!visible || !a) return null;
  return (
    <div ref={ref} tabIndex={-1} className="order-recovery" role="alert" aria-labelledby="order-recovery-title" aria-busy={checking}>
      <div className="orc-text">
        <p id="order-recovery-title" className="orc-title">
          We couldn’t confirm your order
        </p>
        <p>{p?.message}</p>
        <p className="orc-meta">
          {a.summary} · <span aria-label={spokenINR(a.totalPaise)}>{formatINR(a.totalPaise)}</span> · started {timeOf(a.createdAt)}
        </p>
      </div>
      <div className="orc-actions">
        <button
          type="button"
          className="btn btn-primary btn-small"
          aria-disabled={checking || undefined}
          onClick={() => {
            if (!checking) void placement?.recover();
          }}
        >
          {checking ? 'Checking…' : 'Check order status'}
        </button>
        {showOrdersLink ? (
          <Link href="/orders" className="btn btn-quiet btn-small">
            Your orders
          </Link>
        ) : null}
      </div>
    </div>
  );
}
