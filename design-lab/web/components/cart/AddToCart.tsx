'use client';

/**
 * Add to cart, beside the price on kit and product detail (Relay 09).
 *
 *  signed out   → saves one intent (item + option + this page) and opens
 *                 sign-in; after returning the customer confirms once
 *  signed in    → Adding… → "Added to your cart" only after the API confirms
 *  no response  → "We couldn't confirm" with Try again (same request, same
 *                 idempotency key) or Check cart (reload)
 *  conflict     → latest cart loaded; offer the add again, never automatic
 *  unavailable  → the button is disabled with the reason (unavailable size)
 */
import { MicrobeLoading } from '../MicrobeLoading';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';
import { createIntent, returnPath, type CartIntent, type CartItemRef } from '@rb-lab/shared';
import { useDailySession } from '../DailySession';
import { useCart } from './CartProvider';

const itemText = (i: Pick<CartItemRef, 'title' | 'option_label'>) => (i.option_label ? `${i.title} · ${i.option_label}` : i.title);

/** The saved intent for this page, if it is still valid. Cleared by confirm or dismiss. */
export function usePageIntent(matches: (i: CartIntent) => boolean): [CartIntent | null, () => void] {
  const { intents } = useCart();
  const [intent, setIntent] = useState<CartIntent | null>(null);
  const matchRef = useRef(matches);
  matchRef.current = matches;
  useEffect(() => {
    const i = intents.get();
    setIntent(i && returnPath(i.returnTo) === window.location.pathname && matchRef.current(i) ? i : null);
  }, [intents]);
  return [
    intent,
    () => {
      intents.clear();
      setIntent(null);
    },
  ];
}

export function AddToCart({
  item,
  label = 'Add to cart',
  unavailableReason,
  returnTo,
  intent,
  clearIntent,
}: {
  /** Button wording: "Add kit to cart" on test detail (Relay 12), "Add to cart" on products. */
  label?: string;
  /** null while the current selection can't be bought. */
  item: CartItemRef | null;
  unavailableReason?: string;
  /** This page's path (and review params) for the sign-in round trip. */
  returnTo: string;
  intent: CartIntent | null;
  clearIntent: () => void;
}) {
  const daily = useDailySession();
  const { backend, ctrl, state, intents } = useCart();
  const router = useRouter();
  const id = useId();
  const statusId = `${id}-status`;
  const unavailableId = `${id}-unavailable`;
  const confirmId = `${id}-confirm`;
  const statusRef = useRef<HTMLDivElement>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  const signedIn = daily?.state.status === 'signedIn';
  const op = state?.op;
  const mine = (subject?: string) => !!item && subject === item.subject_id;
  const pending = op && mine(op.change.item.subject_id) ? op : null;
  const notice = state?.notice;
  const myNotice = notice && mine(notice.subjectId) ? notice : null;
  const conflict = state?.conflict && mine(state.conflict.change.item.subject_id) ? state.conflict : null;

  useEffect(() => {
    if (myNotice || pending?.status === 'unknown' || conflict) statusRef.current?.focus({ preventScroll: true });
  }, [myNotice, pending?.status, conflict]);

  if (!backend) return null; // connected sign-in without a cart service: no cart offered

  const add = async (ref: CartItemRef) => {
    setLocalError(null);
    if (!signedIn || !ctrl) {
      const saved = createIntent(ref, returnTo, 'web');
      if (saved) intents.set(saved);
      router.push(`/sign-in?next=${encodeURIComponent(returnTo)}`);
      return;
    }
    if (!state?.cart) {
      const opened = await ctrl.open();
      if (!opened.ok) {
        setLocalError(opened.message);
        return;
      }
    }
    const r = await ctrl.add(ref);
    if (!r.ok && r.reason === 'not_ready') setLocalError(r.message);
  };

  // Returned from sign-in with a saved selection: confirm it once.
  if (intent && signedIn) {
    return (
      <div className="cart-confirm" role="group" aria-labelledby={confirmId}>
        <p id={confirmId} className="cart-confirm-title">
          Add <strong>{itemText(intent.item)}</strong> to your cart?
        </p>
        <p className="cart-confirm-sub">You chose this before signing in. Nothing has been added yet.</p>
        <div className="cart-actions">
          <button
            type="button"
            className="btn btn-primary"
            disabled={!!op || !item || item.subject_id !== intent.item.subject_id}
            onClick={() => {
              clearIntent();
              if (item) void add(item);
            }}
          >
            {label}
          </button>
          <button type="button" className="btn btn-secondary" onClick={clearIntent}>
            Not now
          </button>
        </div>
        {!item || item.subject_id !== intent.item.subject_id ? <p className="cart-hint">{unavailableReason ?? 'This selection is no longer available.'}</p> : null}
      </div>
    );
  }

  const busy = pending?.status === 'sending';
  return (
    <div className="add-to-cart">
      <button
        type="button"
        className="btn btn-primary add-to-cart-btn"
        disabled={!item || !!op}
        aria-disabled={!item || undefined}
        aria-describedby={!item ? unavailableId : statusId}
        onClick={() => item && void add(item)}
      >
        {busy ? 'Adding…' : label}
      </button>
      {!item ? (
        <p id={unavailableId} className="cart-hint">
          {unavailableReason ?? 'Unavailable'}
        </p>
      ) : !signedIn ? (
        <p className="cart-hint">You’ll sign in first, then confirm.</p>
      ) : null}
      <div id={statusId} ref={statusRef} tabIndex={-1} className="add-status" aria-live="polite">
        {busy ? <MicrobeLoading announce={false}>Adding to your cart…</MicrobeLoading> : null}
        {pending?.status === 'unknown' ? (
          <div className="daily-banner" data-tone="warning" role="alert">
            <span>{pending.message} It may already be in your cart.</span>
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
        {conflict ? (
          <div className="daily-banner" data-tone="warning" role="alert">
            <span>{conflict.message}</span>
            <span className="cart-actions">
              <button type="button" className="btn btn-secondary btn-small" onClick={() => void ctrl?.reapply()}>
                Add again
              </button>
              <button type="button" className="btn btn-quiet btn-small" onClick={() => ctrl?.dismissConflict()}>
                Not now
              </button>
            </span>
          </div>
        ) : null}
        {myNotice && (myNotice.kind === 'added' || myNotice.kind === 'updated') ? (
          <p className="cart-success" role="status">
            <span aria-hidden="true">✓ </span>
            {myNotice.kind === 'added' ? 'Added to your cart.' : `Your cart now has ${myNotice.quantity} of this.`}{' '}
            <Link href="/cart">View cart</Link>
          </p>
        ) : null}
        {myNotice && (myNotice.kind === 'unavailable' || myNotice.kind === 'max' || myNotice.kind === 'error') ? (
          <p className="daily-banner" data-tone="danger" role="alert">
            {myNotice.message}
          </p>
        ) : null}
        {localError ? (
          <div className="daily-banner" data-tone="danger" role="alert">
            <span>{localError}</span>
            <button type="button" className="btn btn-secondary btn-small" onClick={() => item && void add(item)}>
              Try again
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
