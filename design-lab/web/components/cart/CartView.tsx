'use client';

/**
 * Cart review (Relay 09) — one line per kit or selected size, quantity 1–10,
 * remove, estimated line totals and an estimated subtotal from the unit
 * prices the API returned (paise). A change in flight dims its line and
 * marks the subtotal as updating; an unconfirmed change offers Try again
 * (same request) or Check cart. Stops at review: delivery, quote, order and
 * payment are the next sandbox slice.
 */
import Link from 'next/link';
import { useEffect } from 'react';
import { MAX_LINE_QUANTITY, cartCount, cartEstimate, formatINR, lineEstimate, spokenINR, type CartLine, type CartOp } from '@rb-lab/shared';
import { BackendBadge, useDailySession } from '../DailySession';
import { useCart } from './CartProvider';

export function CartView() {
  const daily = useDailySession();
  const { backend, ctrl, state, checkoutBackend } = useCart();

  useEffect(() => {
    document.title = 'Cart — Rhythm Biome';
  }, []);
  // Re-read on arrival so another device's changes show up.
  useEffect(() => {
    if (ctrl && daily?.state.status === 'signedIn' && ctrl.state.cart) void ctrl.reload();
  }, [ctrl, daily?.state.status]);

  if (!daily || daily.state.status === 'restoring') return <p className="daily-muted">Checking your session…</p>;
  if (!backend) {
    return (
      <div className="catalog-empty" role="status">
        <h1>Cart isn’t available in this preview</h1>
        <p className="lede">The cart service isn’t configured for this build.</p>
      </div>
    );
  }
  if (daily.state.status !== 'signedIn') {
    return (
      <section className="cart-page" aria-labelledby="cart-title">
        <h1 id="cart-title">Your cart</h1>
        <div className="cart-empty">
          <p>{daily.state.status === 'expired' ? 'Your session ended. Sign in again to see your cart.' : 'Sign in to see your cart. It’s saved to your account on web and Android.'}</p>
          <Link href="/sign-in?next=%2Fcart" className="btn btn-primary">
            Sign in
          </Link>
        </div>
      </section>
    );
  }

  const cart = state?.cart ?? null;
  const op = state?.op ?? null;
  const pendingLine = op?.change.lineId;
  const newPending = op && op.change.type === 'put' && op.change.isNew ? op.change : null;
  const lines = cart?.items ?? [];

  return (
    <section className="cart-page" aria-labelledby="cart-title" aria-busy={state?.status === 'opening' || op?.status === 'sending'}>
      <h1 id="cart-title">Your cart</h1>
      <BackendBadge backend={daily.backend} />
      {backend.mode === 'fixture' ? <p className="daily-muted">Cart: {backend.label}. Nothing here reaches a real account.</p> : null}

      {state?.status === 'opening' && !cart ? (
        <div className="catalog-skeleton" aria-busy="true" aria-label="Loading your cart">
          <div className="skeleton-row" />
          <div className="skeleton-row" />
        </div>
      ) : null}

      {state?.error && !cart ? (
        <div className="daily-banner" data-tone="danger" role="alert">
          <span>{state.error}</span>
          <button type="button" className="btn btn-secondary btn-small" onClick={() => void ctrl?.open()}>
            Try again
          </button>
        </div>
      ) : null}

      {op?.status === 'unknown' ? (
        <div className="daily-banner" data-tone="warning" role="alert">
          <span>
            {op.message} ({op.change.type === 'remove' ? `removing ${op.change.item.title}` : `${op.change.item.title}: ${op.change.quantity}`})
          </span>
          <span className="cart-actions">
            <button type="button" className="btn btn-secondary btn-small" onClick={() => void ctrl?.retry()}>
              Try again
            </button>
            <button type="button" className="btn btn-quiet btn-small" onClick={() => void ctrl?.discard()}>
              Check cart
            </button>
          </span>
        </div>
      ) : null}

      {state?.conflict ? (
        <div className="daily-banner" data-tone="warning" role="alert">
          <span>
            {state.conflict.message}{' '}
            {state.conflict.change.type === 'remove'
              ? `Remove ${state.conflict.change.item.title} now?`
              : `Set ${state.conflict.change.item.title} to ${state.conflict.change.quantity} in your latest cart?`}
          </span>
          <span className="cart-actions">
            <button type="button" className="btn btn-secondary btn-small" onClick={() => void ctrl?.reapply()}>
              {state.conflict.change.type === 'remove' ? 'Remove' : 'Apply'}
            </button>
            <button type="button" className="btn btn-quiet btn-small" onClick={() => ctrl?.dismissConflict()}>
              Keep latest
            </button>
          </span>
        </div>
      ) : null}

      <p className="sr-only" aria-live="polite">
        {state?.notice && state.notice.kind === 'removed' ? `${state.notice.title} removed.` : null}
        {state?.notice && state.notice.kind === 'updated' ? `${state.notice.title} quantity ${state.notice.quantity}.` : null}
        {state?.notice && (state.notice.kind === 'error' || state.notice.kind === 'unavailable' || state.notice.kind === 'max') ? state.notice.message : null}
      </p>

      {cart && !lines.length && !newPending ? (
        <div className="cart-empty">
          <p>Your cart is empty.</p>
          <div className="cart-actions">
            <Link href="/tests" className="btn btn-primary">
              Browse tests
            </Link>
            <Link href="/products" className="btn btn-secondary">
              Browse products
            </Link>
          </div>
        </div>
      ) : null}

      {cart && (lines.length || newPending) ? (
        <>
          <ul className="cart-lines" aria-label="Cart items">
            {lines.map((l) => (
              <CartRow key={l.line_id} line={l} pending={pendingLine === l.line_id ? op : null} disabled={!!op} />
            ))}
            {newPending ? (
              <li className="cart-line" data-pending="true" aria-busy="true">
                <div className="cart-line-main">
                  <p className="cart-line-title">{newPending.item.title}</p>
                  {newPending.item.option_label ? <p className="cart-line-option">{newPending.item.option_label}</p> : null}
                </div>
                <p className="cart-pending">{op?.status === 'unknown' ? 'Not confirmed yet' : 'Adding…'}</p>
              </li>
            ) : null}
          </ul>
          <div className="cart-summary" aria-live="polite">
            <p className="cart-subtotal">
              <span>
                Estimated subtotal · {cartCount(cart)} {cartCount(cart) === 1 ? 'item' : 'items'}
              </span>
              <strong aria-label={`Estimated subtotal ${spokenINR(cartEstimate(cart))}`}>{formatINR(cartEstimate(cart))}</strong>
            </p>
            {op ? <p className="cart-pending">Updating — the total will refresh when the change is confirmed.</p> : null}
            <p className="daily-muted">
              Estimate from the last confirmed prices. Delivery, any taxes and the final price are worked out at checkout. No payment is taken in this pilot.
            </p>
            {checkoutBackend ? (
              op || state?.conflict ? (
                <p className="cart-hint" role="status">
                  Finish the change above before continuing to delivery.
                </p>
              ) : (
                <Link href="/checkout" className="btn btn-primary">
                  Continue to delivery
                </Link>
              )
            ) : null}
          </div>
        </>
      ) : null}
    </section>
  );
}

function CartRow({ line, pending, disabled }: { line: CartLine; pending: CartOp | null; disabled: boolean }) {
  const { ctrl } = useCart();
  const name = line.option_label ? `${line.title}, ${line.option_label}` : line.title;
  const shownQty = pending && pending.change.type === 'put' ? pending.change.quantity : line.quantity;
  return (
    <li className="cart-line" data-pending={pending ? 'true' : undefined} aria-busy={pending?.status === 'sending' || undefined}>
      <div className="cart-line-main">
        <p className="cart-line-title">{line.title}</p>
        {line.option_label ? <p className="cart-line-option">{line.option_label}</p> : null}
        <p className="cart-line-unit">
          {formatINR(line.unit_price_paise)} each · {line.kind === 'test' ? 'Kit' : 'Product'}
        </p>
      </div>
      <div className="cart-qty" role="group" aria-label={`Quantity for ${name}`}>
        <button
          type="button"
          className="qty-btn"
          aria-label={`Decrease quantity of ${name}`}
          disabled={disabled || line.quantity <= 1}
          onClick={() => void ctrl?.setQuantity(line.line_id, line.quantity - 1)}
        >
          −
        </button>
        <output className="qty-value" aria-live="polite" aria-label={`Quantity ${shownQty}`}>
          {shownQty}
        </output>
        <button
          type="button"
          className="qty-btn"
          aria-label={`Increase quantity of ${name}`}
          disabled={disabled || line.quantity >= MAX_LINE_QUANTITY}
          onClick={() => void ctrl?.setQuantity(line.line_id, line.quantity + 1)}
        >
          +
        </button>
      </div>
      <p className="cart-line-total" aria-label={`Estimated line total ${spokenINR(lineEstimate(line))}`}>
        {formatINR(lineEstimate(line))}
      </p>
      <button type="button" className="btn btn-quiet btn-small cart-remove" disabled={disabled} onClick={() => void ctrl?.remove(line.line_id)} aria-label={`Remove ${name}`}>
        Remove
      </button>
      {pending ? (
        <p className="cart-pending cart-line-status">
          {pending.status === 'sending' ? (pending.change.type === 'remove' ? 'Removing…' : `Updating to ${pending.change.type === 'put' ? pending.change.quantity : ''}…`) : 'Not confirmed yet'}
        </p>
      ) : null}
    </li>
  );
}
