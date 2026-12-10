'use client';

/**
 * One-page checkout: delivery address and payment methods on the left, the
 * order summary on the right (items with quantities, discount code, totals
 * including GST, terms and Pay). Pay opens the payment on this page
 * (lib/payments.ts); after a successful payment the order is placed and the
 * confirmation page opens.
 *
 * Which responses may be shown is decided in the shared CheckoutController
 * and OrderPlacement; this view renders their state.
 */
import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ADDRESS_FIELDS, SAMPLE_DELIVERY_ADDRESS, formatINR, lineEstimate, spokenINR, type CheckoutState } from '@rb-lab/shared';
import { useDailySession } from '../DailySession';
import { MicrobeLoading } from '../MicrobeLoading';
import { OrderRecovery } from '../orders/OrderRecovery';
import { useCart } from './CartProvider';
import { PAYMENT_MODE, payWithRazorpay } from '../../lib/payments';


function useNow(active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [active]);
  return now;
}

export function CheckoutView() {
  const daily = useDailySession();
  const { backend, ctrl, state, checkout, checkoutState, checkoutBackend, placementState } = useCart();
  const quoteRef = useRef<HTMLDivElement>(null);
  const q = checkoutState?.quote;
  const now = useNow(q?.status === 'ready');

  useEffect(() => {
    document.title = 'Checkout — Rhythm Biome';
  }, []);
  // Arriving here re-reads the cart so the review starts from the server's revision.
  useEffect(() => {
    if (ctrl && daily?.state.status === 'signedIn' && ctrl.state.cart && !ctrl.state.op) void ctrl.reload();
  }, [ctrl, daily?.state.status]);
  useEffect(() => {
    checkout?.tick(now);
  }, [checkout, now]);
  // Move focus to the price area when a result or problem arrives.
  useEffect(() => {
    if (q && q.status !== 'idle' && q.status !== 'requesting') quoteRef.current?.focus({ preventScroll: false });
  }, [q?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  const header = <h1 id="checkout-title">Checkout</h1>;

  if (!daily || daily.state.status === 'restoring') return <MicrobeLoading>Checking your session…</MicrobeLoading>;
  if (!backend || !checkoutBackend) {
    return (
      <section className="checkout-page" aria-labelledby="checkout-title">
        {header}
        <div className="cart-empty">
          <p>Checkout isn’t available in this build.</p>
        </div>
      </section>
    );
  }
  if (daily.state.status !== 'signedIn') {
    return (
      <section className="checkout-page" aria-labelledby="checkout-title">
        {header}
        <div className="cart-empty">
          <p>{daily.state.status === 'expired' ? 'Your session ended. Sign in again to continue to checkout.' : 'Sign in to check delivery and see your price.'}</p>
          <Link href="/sign-in?next=%2Fcheckout" className="btn btn-primary">
            Sign in
          </Link>
        </div>
      </section>
    );
  }

  const cart = state?.cart ?? null;
  if (!cart || !checkout || !checkoutState) {
    return (
      <section className="checkout-page" aria-labelledby="checkout-title" aria-busy="true">
        {header}
        {state?.error ? (
          <div className="daily-banner" data-tone="danger" role="alert">
            <span>{state.error}</span>
            <button type="button" className="btn btn-secondary btn-small" onClick={() => void ctrl?.open()}>
              Try again
            </button>
          </div>
        ) : (
          <MicrobeLoading size="large">Loading your cart…</MicrobeLoading>
        )}
      </section>
    );
  }
  if (!cart.items.length) {
    return (
      <section className="checkout-page" aria-labelledby="checkout-title">
        {header}
        <OrderRecovery />
        <div className="cart-empty">
          <p>Your cart is empty. Add a kit or product before checking out.</p>
          <div className="cart-actions">
            <Link href="/tests" className="btn btn-primary">
              Browse tests
            </Link>
            <Link href="/cart" className="btn btn-secondary">
              Go to cart
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="checkout-page" aria-labelledby="checkout-title">
      {header}
      <OrderRecovery />
      {state?.conflict ? (
        <div className="daily-banner" data-tone="warning" role="alert">
          <span>Your cart was changed somewhere else. Review it, then come back.</span>
          <Link href="/cart" className="btn btn-secondary btn-small">Go to cart</Link>
        </div>
      ) : null}
      <div className="co-grid">
        <div className="co-main">
          <section className="co-card" aria-labelledby="co-address">
            <h2 id="co-address">Delivery address</h2>
            <DeliveryStep st={checkoutState} />
          </section>
          <section className="co-card" aria-labelledby="co-pay">
            <h2 id="co-pay">Payment</h2>
            <p className="co-pay-text">Pay securely on this page after you tap Pay. Choose from:</p>
            <ul className="co-methods" aria-label="Payment methods">
              <li>UPI · any app</li><li>Debit &amp; credit cards</li><li>Netbanking</li><li>Wallets</li><li>EMI &amp; pay later</li><li>Apple Pay</li>
            </ul>
            <p className="field-hint">Card and UPI details are handled by our payment partner. Rhythm Biome never sees or stores them.</p>
          </section>
        </div>
        <aside className="co-summary" aria-labelledby="co-summary-title">
          <h2 id="co-summary-title">Order summary</h2>
          <p className="sr-only" aria-live="polite">
            {q?.status === 'ready' && q.data ? `Total ${spokenINR(q.data.total_paise)}.` : null}
            {placementState?.status === 'sending' && !placementState.message ? ' Placing your order.' : null}
          </p>
          <div ref={quoteRef} tabIndex={-1} className="quote-region" aria-busy={q?.status === 'requesting'}>
            <OrderSummary st={checkoutState} />
          </div>
        </aside>
      </div>
    </section>
  );
}

function DeliveryStep({ st }: { st: CheckoutState }) {
  const { checkout } = useCart();
  const d = st.delivery;
  const sampleSelected = st.addressId === SAMPLE_DELIVERY_ADDRESS.id;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void checkout?.checkDelivery();
  };
  return (
    <div className="delivery">
      {checkout?.backend.addresses ? null : <button
        type="button"
        className="address-card"
        aria-pressed={sampleSelected}
        onClick={() => void checkout?.selectSampleAddress()}
      >
        <span className="address-radio" aria-hidden="true" />
        <span className="address-text">
          <span className="address-label">{SAMPLE_DELIVERY_ADDRESS.label}</span>
          <span className="address-meta">Fictional preview address · PIN {SAMPLE_DELIVERY_ADDRESS.postal_code}</span>
        </span>
        <span className="address-action">{sampleSelected ? 'Selected' : 'Use this address'}</span>
      </button>}
      {checkout?.backend.addresses ? <SavedAddresses st={st} inCheckout /> : null}
      {checkout?.backend.addresses ? null : <form className="pin-form" onSubmit={submit} noValidate>
        <label htmlFor="pin">Delivery PIN code</label>
        <div className="pin-row">
          <input
            id="pin"
            name="postal-code"
            inputMode="numeric"
            autoComplete="postal-code"
            maxLength={6}
            value={st.pin}
            onChange={(e) => checkout?.setPin(e.target.value)}
            aria-invalid={d.status === 'invalid' || undefined}
            aria-describedby="pin-result"
          />
          <button type="submit" className="btn btn-secondary" disabled={d.status === 'checking' || !st.pin}>
            {d.status === 'checking' ? 'Checking…' : 'Check'}
          </button>
        </div>
        <p className="field-hint">Use the PIN check to preview delivery before choosing an address.</p>
      </form>}
      <div id="pin-result" aria-live="polite">
        {d.status === 'checking' ? <MicrobeLoading>Checking delivery to {st.pin}…</MicrobeLoading> : null}
        {d.status === 'serviceable' ? (
          <p className="delivery-ok">
            <span aria-hidden="true">✓ </span>Arrives in about {d.service?.eta_days} days to PIN {st.pin}.
          </p>
        ) : null}
        {d.status === 'unsupported' ? (
          <p className="daily-banner" data-tone="warning" role="status">
            {d.message}
          </p>
        ) : null}
        {d.status === 'invalid' ? (
          <p className="field-error" role="alert">
            {d.message}
          </p>
        ) : null}
        {d.status === 'error' ? (
          <div className="daily-banner" data-tone="danger" role="alert">
            <span>{d.message}</span>
            <button type="button" className="btn btn-secondary btn-small" onClick={() => void checkout?.checkDelivery()}>
              Retry
            </button>
          </div>
        ) : null}
        {st.addressSelected === false && st.pin === SAMPLE_DELIVERY_ADDRESS.postal_code && d.status === 'serviceable' ? (
          <p className="cart-hint">Select an address above to use this PIN.</p>
        ) : null}
      </div>
    </div>
  );
}

/** Relay 31: also used by Account → Saved addresses (same checkout address data). */
export function SavedAddresses({ st, inCheckout = false }: { st: CheckoutState; inCheckout?: boolean }) {
  const { checkout } = useCart();
  useEffect(() => { void checkout?.loadAddresses(); }, [checkout]);
  // At checkout: start with the first saved address, or open the form when there is none.
  const ready = st.addressList === 'ready';
  const count = st.addresses.length;
  useEffect(() => {
    if (!inCheckout || !ready || st.addressEditor) return;
    if (!count) checkout?.openAddressEditor();
    else if (!st.addressSelected) void checkout?.selectAddress(st.addresses[0]);
  }, [inCheckout, ready, count]); // eslint-disable-line react-hooks/exhaustive-deps
  const editor = st.addressEditor;
  const sending = st.addressSave === 'sending';
  const locked = sending || st.addressSave === 'unknown' || st.addressSave === 'stale';

  return (
    <div className="delivery" aria-label="Saved delivery addresses">
      {inCheckout ? null : <strong>Saved addresses</strong>}
      {st.addressList === 'loading' ? <MicrobeLoading>Loading saved addresses…</MicrobeLoading> : null}
      {st.addressList === 'error' ? (
        <div className="daily-banner" role="status">
          <span>Couldn’t load your saved addresses.</span>
          <button type="button" className="btn btn-secondary btn-small" onClick={() => void checkout?.loadAddresses()}>Retry</button>
        </div>
      ) : null}
      {!editor && st.addressList === 'ready' ? (
        <>
          {st.addresses.map(address => (
            <div key={address.id} className="address-item">
              <button type="button" className="address-card" aria-pressed={st.addressId === address.id} onClick={() => void checkout?.selectAddress(address)}>
                <span className="address-radio" aria-hidden="true" />
                <span className="address-text">
                  <span className="address-label">{address.label}</span>
                  <span className="address-meta">{address.recipient_name} · {address.phone}</span>
                  <span className="address-meta">{address.line1}{address.line2 ? `, ${address.line2}` : ''}{address.landmark ? `, near ${address.landmark}` : ''}, {address.city}, {address.state} {address.postal_code}</span>
                </span>
              </button>
              <div className="address-item-actions">
                <button type="button" className="link-button" aria-label={`Edit ${address.label}`} onClick={() => checkout?.openAddressEditor(address)}>Edit</button>
                <button type="button" className="link-button" aria-label={`Remove ${address.label}`} onClick={() => checkout?.openAddressEditor(address, true)}>Remove</button>
              </div>
            </div>
          ))}
          <button type="button" className="btn btn-secondary address-add" onClick={() => checkout?.openAddressEditor()}>+ Add a new address</button>
        </>
      ) : null}
      {editor ? (
        <form className="delivery daily-form address-form" onSubmit={e => { e.preventDefault(); void checkout?.saveAddress(); }} noValidate>
          <h3>{editor.remove ? 'Remove saved address?' : editor.original ? 'Edit address' : 'Add a new address'}</h3>
          {editor.remove ? <p>{editor.original?.label} will be removed from your saved addresses.</p> : ADDRESS_FIELDS.map(field => (
            <label key={field.name} className="daily-field">
              {field.label}
              <input
                value={editor.draft[field.name] ?? ''}
                maxLength={field.max}
                inputMode={field.name === 'postal_code' ? 'numeric' : field.name === 'phone' ? 'tel' : undefined}
                autoComplete="off"
                onChange={e => checkout?.changeAddressField(field.name, e.target.value)}
                readOnly={locked}
              />
            </label>
          ))}
          {st.addressMessage ? <p className="field-error" role="alert">{st.addressMessage}</p> : null}
          <div className="cart-actions">
            <button type="submit" className="btn btn-primary" disabled={sending || st.addressSave === 'stale' || st.addressList === 'loading'}>
              {sending ? 'Saving…' : st.addressSave === 'unknown' ? 'Retry' : editor.remove ? 'Remove address' : 'Save address'}
            </button>
            <button type="button" className="btn btn-secondary" disabled={sending} onClick={() => checkout?.closeAddressEditor()}>
              {st.addressSave === 'unknown' || st.addressSave === 'stale' ? 'Close' : 'Cancel'}
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}

function OrderSummary({ st }: { st: CheckoutState }) {
  const { ctrl, state, checkout, placement, placementState } = useCart();
  const daily = useDailySession();
  const cart = state?.cart ?? null;
  const op = state?.op ?? null;
  const q = st.quote;
  const review = placementState?.status === 'review' ? placementState.message : null;
  const blocker = checkout?.quoteBlocker() ?? null;
  // The total updates by itself: after an address is chosen, after a cart or
  // code change, and when a held price expires. Failures wait for Try again.
  const auto = (q.status === 'idle' || q.status === 'stale' || q.status === 'expired') && !blocker && !review && !op;
  useEffect(() => {
    if (auto) void checkout?.requestQuote();
  }, [auto, checkout, st.version]);

  const [agreed, setAgreed] = useState(false);
  const [nudge, setNudge] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const quote = q.status === 'ready' && q.data ? q.data : null;
  const updating = q.status === 'requesting' || !!op || auto;
  const placing = placementState?.status === 'sending';
  if (!cart) return null;
  const lineFinal = (id: string) => quote?.allocations.find((a) => a.line_id === id && a.component_key === 'item')?.final_paise;
  const placeBlocker = placement ? placement.placeBlocker() : 'Orders aren’t available right now.';

  const pay = async () => {
    setPayError(null);
    if (!st.addressSelected) { setNudge('Choose a delivery address first.'); return; }
    if (!agreed) { setNudge('Please accept the terms to continue.'); return; }
    if (!quote || updating) { setNudge('Your total is still updating. Try again in a moment.'); return; }
    if (placeBlocker) { setNudge(placeBlocker); return; }
    setNudge(null);
    if (PAYMENT_MODE === 'test') { setSheet(true); return; }
    const result = await payWithRazorpay({
      quoteId: quote.id,
      token: null,
      prefill: { email: daily?.state.email ?? undefined },
    }).catch((e: unknown) => ({ status: 'failed' as const, message: e instanceof Error ? e.message : 'Payment couldn’t start.' }));
    if (result.status === 'paid') void placement?.place();
    else if (result.status === 'failed') setPayError(result.message);
  };

  return (
    <div className="co-summary-body">
      <ul className="co-lines" aria-label="Items">
        {cart.items.map((l) => {
          const name = l.option_label ? `${l.title}, ${l.option_label}` : l.title;
          const pending = op?.change.lineId === l.line_id && op.change.type === 'put' ? op.change.quantity : null;
          const final = lineFinal(l.line_id);
          return (
            <li key={l.line_id} className="co-line" data-pending={op?.change.lineId === l.line_id || undefined}>
              <div className="co-line-text">
                <span className="co-line-title">{l.title}</span>
                {l.option_label ? <span className="co-line-option">{l.option_label}</span> : null}
                <span className="co-line-unit">{formatINR(l.unit_price_paise)} each</span>
              </div>
              <div className="co-line-side">
                <span className="co-line-price" aria-label={spokenINR(final ?? lineEstimate(l))}>{formatINR(final ?? lineEstimate(l))}</span>
                <div className="cart-qty co-qty" role="group" aria-label={`Quantity for ${name}`}>
                  <button type="button" className="qty-btn" aria-label={l.quantity <= 1 ? `Remove ${name}` : `Decrease quantity of ${name}`} disabled={!!op || placing}
                    onClick={() => void (l.quantity <= 1 ? ctrl?.remove(l.line_id) : ctrl?.setQuantity(l.line_id, l.quantity - 1))}>
                    {l.quantity <= 1 ? <TrashIcon /> : '−'}
                  </button>
                  <output className="qty-value" aria-live="polite">{pending ?? l.quantity}</output>
                  <button type="button" className="qty-btn" aria-label={`Increase quantity of ${name}`} disabled={!!op || placing || l.quantity >= 10}
                    onClick={() => void ctrl?.setQuantity(l.line_id, l.quantity + 1)}>+</button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <CouponBox st={st} messages={quote?.coupon_messages ?? []} applied={!!quote && quote.discount_paise > 0} />

      {q.status === 'unknown' || q.status === 'error' || q.status === 'unavailable' || q.status === 'empty' || review ? (
        <div className="daily-banner" data-tone="warning" role="alert">
          <span>{review ?? q.message ?? 'We couldn’t work out your total.'}</span>
          {q.status === 'unavailable' || q.status === 'empty' ? null : (
            <button type="button" className="btn btn-secondary btn-small" onClick={() => void (q.status === 'unknown' ? checkout?.retryQuote() : checkout?.requestQuote())}>Try again</button>
          )}
        </div>
      ) : null}

      <dl className="co-totals" aria-label="Price breakdown" data-updating={updating || undefined}>
        <div><dt>Subtotal</dt><dd>{formatINR(quote?.subtotal_paise ?? cart.items.reduce((n, l) => n + lineEstimate(l), 0))}</dd></div>
        {quote?.discount_paise ? (
          <div className="co-discount"><dt>Discount{st.coupon ? ` (${st.coupon})` : ''}</dt><dd>−{formatINR(quote.discount_paise)}</dd></div>
        ) : null}
        <div><dt>Delivery</dt><dd>{quote ? (quote.shipping_paise ? formatINR(quote.shipping_paise) : 'Free') : <span className="co-muted">{st.addressSelected ? 'Calculating…' : 'Add an address'}</span>}</dd></div>
        <div className="co-total">
          <dt>Total</dt>
          <dd aria-label={quote ? spokenINR(quote.total_paise) : undefined}>{quote ? formatINR(quote.total_paise) : '—'}</dd>
        </div>
        <div className="co-gst"><dt>{quote?.tax_paise ? `Includes ${formatINR(quote.tax_paise)} GST` : 'Prices include GST'}</dt><dd /></div>
      </dl>

      <label className="co-terms">
        <input type="checkbox" checked={agreed} onChange={(e) => { setAgreed(e.target.checked); if (e.target.checked) setNudge(null); }} />
        <span>I agree to the <Link href="/help">Terms of sale</Link>, <Link href="/help">Refund policy</Link> and <Link href="/account/privacy">Privacy policy</Link>.</span>
      </label>

      {nudge ? <p className="field-error" role="alert">{nudge}</p> : null}
      {payError ? <p className="daily-banner" data-tone="danger" role="alert">{payError}</p> : null}

      <button type="button" className="btn btn-primary co-pay-btn" onClick={() => void pay()} aria-disabled={placing || undefined} disabled={placing}>
        {placing ? 'Confirming your order…' : quote ? `Pay ${formatINR(quote.total_paise)}` : 'Pay'}
        <LockIcon />
      </button>
      {PAYMENT_MODE === 'test' ? <p className="co-test-note">Test mode · no real money moves and no kit ships.</p> : null}
      {placing ? <MicrobeLoading>Confirming your order. Keep this page open.</MicrobeLoading> : null}

      {sheet && quote ? (
        <TestPaymentSheet amountPaise={quote.total_paise} onClose={() => setSheet(false)}
          onPaid={() => { setSheet(false); void placement?.place(); }}
          onFailed={(m) => { setSheet(false); setPayError(m); }} />
      ) : null}
    </div>
  );
}

const METHODS = [
  { key: 'upi', label: 'UPI', detail: 'Pay with Google Pay, PhonePe, Paytm, BHIM or any UPI app. On a phone your UPI app opens; on a computer you scan a QR code.' },
  { key: 'card', label: 'Cards', detail: 'Visa, Mastercard, RuPay and American Express debit and credit cards, with your bank’s OTP check.' },
  { key: 'netbanking', label: 'Netbanking', detail: 'All major Indian banks. You sign in on your bank’s page and come back here.' },
  { key: 'wallet', label: 'Wallets', detail: 'Popular wallets such as Paytm, PhonePe and Amazon Pay.' },
  { key: 'emi', label: 'EMI / Pay later', detail: 'Card EMI and pay-later options, where your bank or provider offers them.' },
  { key: 'applepay', label: 'Apple Pay', detail: 'On Safari with a supported card. Shown only where it’s available.' },
] as const;

/** In-page test payment: shows the methods the real gateway offers. Collects no card or UPI details. */
function TestPaymentSheet({ amountPaise, onClose, onPaid, onFailed }: { amountPaise: number; onClose: () => void; onPaid: () => void; onFailed: (m: string) => void }) {
  const [method, setMethod] = useState<(typeof METHODS)[number]['key']>('upi');
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !busy) onClose(); };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; prev?.focus(); };
  }, [busy, onClose]);
  const current = METHODS.find((m) => m.key === method)!;
  const succeed = () => { setBusy(true); setTimeout(onPaid, 900); };
  return (
    <div className="pay-overlay" onPointerDown={(e) => { if (e.target === e.currentTarget && !busy) onClose(); }}>
      <div ref={ref} className="pay-sheet" role="dialog" aria-modal="true" aria-labelledby="pay-title">
        <div className="pay-head">
          <div>
            <p className="pay-eyebrow">Rhythm Biome · Test payment</p>
            <h2 id="pay-title">Pay {formatINR(amountPaise)}</h2>
          </div>
          <button type="button" className="btn btn-quiet btn-small" onClick={onClose} disabled={busy} aria-label="Close payment">✕</button>
        </div>
        <div className="pay-body">
          <div className="pay-tabs" role="tablist" aria-label="Payment method" aria-orientation="vertical">
            {METHODS.map((m) => (
              <button key={m.key} type="button" role="tab" aria-selected={m.key === method} aria-controls="pay-panel" onClick={() => setMethod(m.key)}
                onKeyDown={(e) => {
                  const i = METHODS.findIndex((x) => x.key === method);
                  if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); setMethod(METHODS[(i + 1) % METHODS.length].key); }
                  if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); setMethod(METHODS[(i + METHODS.length - 1) % METHODS.length].key); }
                }}>
                {m.label}
              </button>
            ))}
          </div>
          <div id="pay-panel" role="tabpanel" className="pay-panel" aria-label={current.label}>
            <h3>{current.label}</h3>
            <p>{current.detail}</p>
            <p className="pay-test-box"><strong>Test mode.</strong> The live payment form appears here once the payment account is connected. Choose an outcome to try the rest of checkout.</p>
            <div className="pay-actions">
              <button type="button" className="btn btn-primary" onClick={succeed} disabled={busy}>{busy ? 'Processing…' : `Simulate successful payment`}</button>
              <button type="button" className="btn btn-quiet" disabled={busy} onClick={() => onFailed('The test payment failed. Nothing was charged, and you can try again.')}>Simulate a failed payment</button>
            </div>
          </div>
        </div>
        <p className="pay-foot"><LockIcon /> Secured payment · Rhythm Biome never stores your card or UPI details</p>
      </div>
    </div>
  );
}

function LockIcon() {
  return (
    <svg className="lock-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" focusable="false">
      <rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}
function TrashIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true" focusable="false">
      <path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13" />
    </svg>
  );
}


/** Discount code box above the price breakdown. */
function CouponBox({ st, messages, applied }: { st: CheckoutState; messages: readonly string[]; applied: boolean }) {
  const { checkout } = useCart();
  const [code, setCode] = useState(st.coupon ?? '');
  const [open, setOpen] = useState(!!st.coupon);
  const busy = st.quote.status === 'requesting';
  if (!open) {
    return (
      <button type="button" className="btn btn-quiet coupon-open" onClick={() => setOpen(true)}>
        Have a discount code?
      </button>
    );
  }
  return (
    <form className="coupon-box" noValidate onSubmit={(e) => { e.preventDefault(); void checkout?.setCoupon(code || null); }}>
      <label htmlFor="coupon">Discount code</label>
      <div className="pin-row">
        <input id="coupon" className="coupon-input" value={code} maxLength={24} autoComplete="off" autoCapitalize="characters" spellCheck={false}
          onChange={(e) => setCode(e.target.value.toUpperCase())} aria-describedby="coupon-result" readOnly={busy} />
        {st.coupon && applied ? (
          <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => { setCode(''); void checkout?.setCoupon(null); }}>Remove</button>
        ) : (
          <button type="submit" className="btn btn-secondary" disabled={busy || !code.trim()}>Apply</button>
        )}
      </div>
      <p id="coupon-result" aria-live="polite" className={applied ? 'delivery-ok' : messages.length ? 'field-error' : 'field-hint'}>
        {messages[0] ?? ''}
      </p>
    </form>
  );
}
