'use client';

/**
 * Sandbox checkout (Relay 10 review + Relay 11 order): delivery PIN check
 * with the labelled sample address, the confirmed cart, the server's priced
 * quote, and an explicit Place sandbox order. A placed order is a test record
 * with payment pending — nothing is charged and nothing ships.
 *
 * Which responses may be shown is decided in the shared CheckoutController
 * and OrderPlacement; this view renders their state, shows the confirmation
 * page only once the API has returned the order, and routes the customer
 * back to the cart whenever the cart must change first.
 */
import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ADDRESS_FIELDS, SAMPLE_DELIVERY_ADDRESS, cartCount, formatINR, lineEstimate, quoteExpiresInMs, spokenINR, type CheckoutState, type Quote } from '@rb-lab/shared';
import { BackendBadge, useDailySession } from '../DailySession';
import { MicrobeLoading } from '../MicrobeLoading';
import { OrderRecovery } from '../orders/OrderRecovery';
import { useCart } from './CartProvider';

const timeOf = (iso: string) => new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });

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
    document.title = 'Delivery and price — Rhythm Biome';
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

  const header = (
    <>
      <h1 id="checkout-title">Delivery and price</h1>
      <p className="sandbox-note">
        <strong>Sandbox checkout.</strong> This is a test checkout: placing an order creates a test record, no real payment is collected and no kit ships.
      </p>
    </>
  );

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

  const unsettled = !!state?.op || !!state?.conflict;
  return (
    <section className="checkout-page" aria-labelledby="checkout-title">
      {header}
      <BackendBadge backend={daily.backend} />
      <OrderRecovery />
      {unsettled ? (
        <div className="daily-banner" data-tone="warning" role="alert">
          <span>Your cart has a change that isn’t confirmed yet. Finish it in the cart before checking out.</span>
          <Link href="/cart" className="btn btn-secondary btn-small">
            Go to cart
          </Link>
        </div>
      ) : null}
      <ol className="checkout-steps">
        <li className="checkout-step" aria-labelledby="step-delivery">
          <h2 id="step-delivery">
            <span className="step-num" aria-hidden="true">
              1
            </span>
            Delivery
          </h2>
          <DeliveryStep st={checkoutState} />
        </li>
        <li className="checkout-step" aria-labelledby="step-items">
          <div className="step-head">
            <h2 id="step-items">
              <span className="step-num" aria-hidden="true">
                2
              </span>
              Your items
            </h2>
            <Link href="/cart" className="btn btn-quiet btn-small">
              Edit cart
            </Link>
          </div>
          <ul className="checkout-items" aria-label="Items in your cart">
            {cart.items.map((l) => (
              <li key={l.line_id}>
                <span className="ci-title">
                  {l.title}
                  {l.option_label ? <span className="ci-option"> · {l.option_label}</span> : null}
                </span>
                <span className="ci-qty">× {l.quantity}</span>
                <span className="ci-est" aria-label={`Cart estimate ${spokenINR(lineEstimate(l))}`}>
                  {formatINR(lineEstimate(l))}
                </span>
              </li>
            ))}
          </ul>
          <p className="daily-muted">
            {cartCount(cart)} {cartCount(cart) === 1 ? 'item' : 'items'} · cart estimates. The price below comes from the server.
          </p>
        </li>
        <li className="checkout-step" aria-labelledby="step-price">
          <h2 id="step-price">
            <span className="step-num" aria-hidden="true">
              3
            </span>
            Price
          </h2>
          <p className="sr-only" aria-live="polite">
            {q?.status === 'requesting' ? 'Getting your price.' : null}
            {q?.status === 'ready' && q.data ? `Price ready. Total ${spokenINR(q.data.total_paise)}.` : null}
            {q?.status === 'expired' ? 'This price has expired.' : null}
            {placementState?.status === 'sending' && !placementState.message ? ' Placing your sandbox order.' : null}
          </p>
          <div ref={quoteRef} tabIndex={-1} className="quote-region" aria-busy={q?.status === 'requesting'}>
            <PriceStep st={checkoutState} now={now} />
          </div>
        </li>
      </ol>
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
      <button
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
      </button>
      {checkout?.backend.addresses ? <SavedAddresses st={st} /> : null}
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
            <span aria-hidden="true">✓ </span>Delivers to {st.pin} in about {d.service?.eta_days} days (estimate).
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
export function SavedAddresses({ st }: { st: CheckoutState }) {
  const { checkout } = useCart();
  useEffect(() => { void checkout?.loadAddresses(); }, [checkout]);
  const editor = st.addressEditor;
  const sending = st.addressSave === 'sending';
  const locked = sending || st.addressSave === 'unknown' || st.addressSave === 'stale';

  return (
    <div className="delivery" aria-label="Saved delivery addresses">
      <strong>Saved addresses</strong>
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
            <div key={address.id} className="delivery">
              <button type="button" className="address-card" aria-pressed={st.addressId === address.id} onClick={() => void checkout?.selectAddress(address)}>
                <span className="address-radio" aria-hidden="true" />
                <span className="address-text">
                  <span className="address-label">{address.label}</span>
                  <span className="address-meta">{address.recipient_name} · {address.line1}{address.line2 ? `, ${address.line2}` : ''} · {address.city}, {address.state} {address.postal_code}</span>
                </span>
              </button>
              <div className="cart-actions">
                <button type="button" className="btn btn-quiet btn-small" aria-label={`Edit ${address.label}`} onClick={() => checkout?.openAddressEditor(address)}>Edit</button>
                <button type="button" className="btn btn-quiet btn-small" aria-label={`Remove ${address.label}`} onClick={() => checkout?.openAddressEditor(address, true)}>Remove</button>
              </div>
            </div>
          ))}
          <button type="button" className="btn btn-secondary" onClick={() => checkout?.openAddressEditor()}>Add a new address</button>
        </>
      ) : null}
      {editor ? (
        <form className="delivery daily-form" onSubmit={e => { e.preventDefault(); void checkout?.saveAddress(); }} noValidate>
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

function PriceStep({ st, now }: { st: CheckoutState; now: number }) {
  const { checkout, placementState } = useCart();
  const q = st.quote;
  // After a rejected order, say plainly that no order was created.
  const review = placementState?.status === 'review' ? placementState.message : null;
  const blocker = checkout?.quoteBlocker() ?? null;
  const request = () => void checkout?.requestQuote();
  // The total appears by itself once an address is chosen (no "get price" step).
  // Failures don't retry on their own; the customer gets a Try again button.
  const auto = (q.status === 'idle' || q.status === 'stale') && !blocker && !review;
  useEffect(() => {
    if (auto) void checkout?.requestQuote();
  }, [auto, checkout, st.version]);

  if (q.status === 'requesting') return <MicrobeLoading announce={false}>Getting your price…</MicrobeLoading>;
  if (q.status === 'unknown') {
    return (
      <div className="daily-banner" data-tone="warning" role="alert">
        <span>{q.message}</span>
        <button type="button" className="btn btn-secondary btn-small" onClick={() => void checkout?.retryQuote()}>
          Retry
        </button>
      </div>
    );
  }
  if (q.status === 'unavailable' || q.status === 'empty') {
    return (
      <div className="daily-banner" data-tone="danger" role="alert">
        <span>{q.message}</span>
        <Link href="/cart" className="btn btn-secondary btn-small">
          Edit cart
        </Link>
      </div>
    );
  }
  if ((q.status === 'ready' || q.status === 'expired') && q.data) {
    return <QuoteReview quote={q.data} st={st} now={now} />;
  }
  return (
    <div className="price-start">
      {review || q.status === 'stale' || q.status === 'error' || q.message ? (
        <p className="daily-banner" data-tone={q.status === 'error' ? 'danger' : 'warning'} role={q.status === 'error' || review ? 'alert' : 'status'}>
          {review ?? q.message}
        </p>
      ) : null}
      {blocker ? (
        <p id="price-blocker" className="cart-hint">
          {blocker}
        </p>
      ) : auto ? (
        <MicrobeLoading announce={false}>Working out your total…</MicrobeLoading>
      ) : (
        <button type="button" className="btn btn-primary" onClick={request}>Try again</button>
      )}
    </div>
  );
}

function QuoteReview({ quote, st, now }: { quote: Quote; st: CheckoutState; now: number }) {
  const { checkout, placementState } = useCart();
  const expired = st.quote.status === 'expired';
  const placing = placementState?.status === 'sending';
  const refreshBlocked = !!checkout?.quoteBlocker() || placing;
  const review = placementState?.status === 'review' ? placementState.message : null;
  // `now` drives the once-a-second re-render; read the clock directly so the first frame is exact.
  const left = Math.max(0, quoteExpiresInMs(quote, Math.max(now, Date.now())));
  const mins = Math.ceil(left / 60000);
  const lineFor = (id: string) => st.quote.lines.find((l) => l.line_id === id);
  return (
    <div className="quote" data-expired={expired || undefined}>
      {st.quote.priceChanges.length ? (
        <div className="price-change" role="status">
          <p className="price-change-title">Prices changed since you added these items</p>
          <ul>
            {st.quote.priceChanges.map((c) => (
              <li key={c.lineId}>
                {c.title}
                {c.option_label ? ` · ${c.option_label}` : ''} (× {c.quantity}): <s aria-label={`was ${spokenINR(c.estimatePaise)}`}>{formatINR(c.estimatePaise)}</s>{' '}
                <span aria-hidden="true">→</span> <strong aria-label={`now ${spokenINR(c.quotedPaise)}`}>{formatINR(c.quotedPaise)}</strong>
              </li>
            ))}
          </ul>
          <p className="cart-hint">The total below uses the current prices.</p>
        </div>
      ) : null}
      <CouponBox st={st} messages={quote.coupon_messages} applied={quote.discount_paise > 0} />
      <dl className="quote-table" aria-label="Price breakdown">
        {quote.allocations
          .filter((a) => a.component_key === 'item')
          .map((a) => {
            const l = lineFor(a.line_id);
            return (
              <div key={a.line_id} className="qt-row">
                <dt>
                  {l?.title ?? 'Item'}
                  {l?.option_label ? ` · ${l.option_label}` : ''}
                  {l ? ` × ${l.quantity}` : ''}
                </dt>
                <dd aria-label={spokenINR(a.final_paise)}>{formatINR(a.final_paise)}</dd>
              </div>
            );
          })}
        <div className="qt-row qt-sub">
          <dt>Subtotal</dt>
          <dd aria-label={spokenINR(quote.subtotal_paise)}>{formatINR(quote.subtotal_paise)}</dd>
        </div>
        {quote.discount_paise ? (
          <div className="qt-row">
            <dt>Discount{st.coupon ? ` (${st.coupon})` : ''}</dt>
            <dd aria-label={`minus ${spokenINR(quote.discount_paise)}`}>−{formatINR(quote.discount_paise)}</dd>
          </div>
        ) : null}
        <div className="qt-row">
          <dt>Delivery</dt>
          <dd aria-label={spokenINR(quote.shipping_paise)}>{formatINR(quote.shipping_paise)}</dd>
        </div>
        <div className="qt-row qt-total">
          <dt>Total to pay</dt>
          <dd aria-label={`Total ${spokenINR(quote.total_paise)}`}>{formatINR(quote.total_paise)}</dd>
        </div>
        {/* Indian consumer prices are GST-inclusive: GST is shown as part of the total, never added on top. */}
        <div className="qt-row qt-tax">
          <dt>{quote.tax_paise ? 'Includes GST' : 'All prices include GST'}</dt>
          <dd aria-label={quote.tax_paise ? spokenINR(quote.tax_paise) : undefined}>{quote.tax_paise ? formatINR(quote.tax_paise) : ''}</dd>
        </div>
      </dl>
      {expired ? (
        <div className="daily-banner" data-tone="warning" role="alert">
          <span>{review ?? `This price expired at ${timeOf(quote.expires_at)}. Refresh it to see the current total.`}</span>
          <button type="button" className="btn btn-primary btn-small" onClick={() => void checkout?.requestQuote()} disabled={refreshBlocked}>
            Refresh price
          </button>
        </div>
      ) : (
        <>
          <p className="quote-expiry">
            Price held until {timeOf(quote.expires_at)} · {mins <= 1 ? 'under a minute' : `${mins} min`} left{' '}
            <button type="button" className="link-button" onClick={() => void checkout?.requestQuote()} disabled={refreshBlocked}>
              Refresh price
            </button>
          </p>
          <PlaceOrder quote={quote} />
        </>
      )}
    </div>
  );
}

/** Relay 11: explicit sandbox order confirmation beside the reviewed total. */
function PlaceOrder({ quote }: { quote: Quote }) {
  const { placement, placementState: p } = useCart();
  const blocker = placement ? placement.placeBlocker() : 'Orders aren’t available in this build.';
  const sending = p?.status === 'sending' && !p.message;
  const problem = p?.status === 'error' ? p.message : null;
  const inactive = !!blocker;
  return (
    <section className="place-order" aria-labelledby="place-title">
      <h3 id="place-title" className="place-title">
        Confirm your sandbox order
      </h3>
      <p id="place-note" className="place-note">
        This creates a test order record. <strong>No payment is collected and no kit ships.</strong> The order stays payment pending.
      </p>
      {problem ? (
        <p className="daily-banner" data-tone="danger" role="alert">
          {problem}
        </p>
      ) : null}
      <div className="place-row">
        <p className="place-total" id="place-total">
          <span>Total</span> <strong aria-label={spokenINR(quote.total_paise)}>{formatINR(quote.total_paise)}</strong>
        </p>
        <button
          type="button"
          className="btn btn-primary place-btn"
          aria-disabled={inactive || undefined}
          aria-describedby={`place-total place-note${blocker && !sending ? ' place-blocker' : ''}`}
          onClick={() => {
            if (!inactive) void placement?.place();
          }}
        >
          {sending ? 'Placing order…' : 'Place sandbox order'}
        </button>
      </div>
      {blocker && !sending ? (
        <p id="place-blocker" className="cart-hint">
          {blocker}
        </p>
      ) : null}
      {sending ? (
        <MicrobeLoading>Placing your sandbox order. Keep this page open.</MicrobeLoading>
      ) : null}
    </section>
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
