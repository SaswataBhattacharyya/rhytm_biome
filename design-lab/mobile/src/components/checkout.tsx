/**
 * Android sandbox checkout (Relay 10 review + Relay 11 order). Same states
 * and copy as web: sample address + PIN check, the confirmed cart, the
 * server's priced quote with any price change called out first, expiry and
 * refresh, then an explicit Place sandbox order. A placed order is a test
 * record with payment pending. All response rules live in the shared
 * CheckoutController and OrderPlacement.
 */
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Pressable, TextInput, View } from 'react-native';
import {
  SAMPLE_DELIVERY_ADDRESS,
  cartCount,
  formatINR,
  lineEstimate,
  quoteExpiresInMs,
  spokenINR,
  type CheckoutState,
  type Quote,
} from '@rb-lab/shared';
import { useCart } from '../data/CartProvider';
import { useDaily } from '../data/DailyProvider';
import { F, useAppTheme } from '../theme/ThemeProvider';
import { OrderRecovery } from './orders';
import { Banner, Button, Card, Skeleton, Txt } from './ui';

const timeOf = (iso: string) => new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });

function Step({ n, title, right, children }: { n: number; title: string; right?: ReactNode; children: ReactNode }) {
  return (
    <Card>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <Txt variant="title" accessibilityRole="header">
          {n}. {title}
        </Txt>
        {right}
      </View>
      {children}
    </Card>
  );
}

export function CheckoutContent() {
  const { backend, ctrl, state, checkout, checkoutState, checkoutBackend } = useCart();
  const { session, backend: daily } = useDaily();
  const q = checkoutState?.quote;
  const [now, setNow] = useState(Date.now());

  useFocusEffect(
    useCallback(() => {
      if (ctrl && session.status === 'signedIn' && ctrl.state.cart && !ctrl.state.op) void ctrl.reload();
    }, [ctrl, session.status]),
  );
  useEffect(() => {
    if (q?.status !== 'ready') return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [q?.status]);
  useEffect(() => {
    checkout?.tick(now);
  }, [checkout, now]);
  // Announce price outcomes for TalkBack.
  useEffect(() => {
    if (!q) return;
    if (q.status === 'ready' && q.data) AccessibilityInfo.announceForAccessibility(`Price ready. Total ${spokenINR(q.data.total_paise)}`);
    else if (q.status !== 'idle' && q.status !== 'requesting' && q.message) AccessibilityInfo.announceForAccessibility(q.message);
  }, [q?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  const note = (
    <Banner tone="warning" title="Sandbox checkout" body="Fictional address only. Placing an order creates a test record: no payment is collected and no kit ships." />
  );
  if (!backend || !checkoutBackend) return <Banner title="Checkout isn’t available" body="The checkout service isn’t configured for this build." />;
  if (session.status !== 'signedIn') {
    return (
      <View style={{ gap: 12 }}>
        {note}
        <Card>
          <Txt>{session.status === 'expired' ? 'Your session ended. Sign in again to continue to checkout.' : 'Sign in to check delivery and see your price.'}</Txt>
          <Button label="Sign in" onPress={() => router.push({ pathname: '/sign-in', params: { next: '/checkout' } })} />
        </Card>
      </View>
    );
  }
  const cart = state?.cart ?? null;
  if (!cart || !checkout || !checkoutState) {
    return state?.error ? (
      <Banner tone="danger" title="Couldn’t load your cart" body={state.error}>
        <Button label="Try again" kind="secondary" onPress={() => void ctrl?.open()} style={{ marginTop: 6 }} />
      </Banner>
    ) : (
      <View accessibilityLabel="Loading your cart" accessibilityState={{ busy: true }}>
        <Skeleton height={96} />
      </View>
    );
  }
  if (!cart.items.length) {
    return (
      <View style={{ gap: 12 }}>
        {note}
        <OrderRecovery />
        <Card>
          <Txt>Your cart is empty. Add a kit or product before checking out.</Txt>
          <Button label="Browse tests" onPress={() => router.push({ pathname: '/explore', params: { section: 'tests' } })} />
          <Button label="Go to cart" kind="secondary" onPress={() => router.replace('/cart')} />
        </Card>
      </View>
    );
  }
  const unsettled = !!state?.op || !!state?.conflict;
  return (
    <View style={{ gap: 12 }}>
      {note}
      <Txt variant="caption" tone="muted">
        {daily.mode === 'connected' ? `Connected · synthetic pilot (${checkoutBackend.label})` : `Fixture preview · ${checkoutBackend.label} · not connected to an account`}
      </Txt>
      <OrderRecovery />
      {unsettled ? (
        <Banner tone="warning" title="Cart change not confirmed" body="Finish it in the cart before checking out.">
          <Button label="Go to cart" kind="secondary" onPress={() => router.back()} style={{ marginTop: 6 }} />
        </Banner>
      ) : null}
      <Step n={1} title="Delivery">
        <DeliveryStep st={checkoutState} />
      </Step>
      <Step n={2} title="Your items" right={<Button label="Edit cart" kind="quiet" onPress={() => (router.canGoBack() ? router.back() : router.replace('/cart'))} />}>
        {cart.items.map((l) => (
          <View key={l.line_id} style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }}>
            <Txt variant="bodyStrong" style={{ flexShrink: 1 }}>
              {l.title}
              {l.option_label ? ` · ${l.option_label}` : ''} × {l.quantity}
            </Txt>
            <Txt variant="data" tone="secondary" accessibilityLabel={`Cart estimate ${spokenINR(lineEstimate(l))}`}>
              {formatINR(lineEstimate(l))}
            </Txt>
          </View>
        ))}
        <Txt variant="caption" tone="muted">
          {cartCount(cart)} {cartCount(cart) === 1 ? 'item' : 'items'} · cart estimates. The price below comes from the server.
        </Txt>
      </Step>
      <Step n={3} title="Price">
        <PriceStep st={checkoutState} now={now} />
      </Step>
    </View>
  );
}

function DeliveryStep({ st }: { st: CheckoutState }) {
  const { colors } = useAppTheme();
  const { checkout } = useCart();
  const d = st.delivery;
  const pinRef = useRef<TextInput>(null);
  return (
    <View style={{ gap: 12 }}>
      <Pressable
        accessibilityRole="radio"
        accessibilityState={{ checked: st.addressSelected }}
        accessibilityLabel={`${SAMPLE_DELIVERY_ADDRESS.label}, fictional preview address, PIN ${SAMPLE_DELIVERY_ADDRESS.postal_code}`}
        accessibilityHint={st.addressSelected ? undefined : 'Selects this address and checks delivery'}
        onPress={() => void checkout?.selectSampleAddress()}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          minHeight: 64,
          padding: 12,
          borderRadius: 14,
          borderWidth: st.addressSelected ? 2.5 : 1.5,
          borderColor: st.addressSelected ? colors.text : colors.border,
          backgroundColor: colors.canvas,
          opacity: pressed ? 0.85 : 1,
        })}
      >
        <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.text, alignItems: 'center', justifyContent: 'center' }}>
          {st.addressSelected ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.text }} /> : null}
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt variant="bodyStrong">{SAMPLE_DELIVERY_ADDRESS.label}</Txt>
          <Txt variant="caption" tone="muted">
            Fictional preview address · PIN {SAMPLE_DELIVERY_ADDRESS.postal_code}
          </Txt>
        </View>
      </Pressable>
      <View style={{ gap: 6 }}>
        <Txt variant="label" nativeID="pin-label">
          Delivery PIN code
        </Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <TextInput
            ref={pinRef}
            accessibilityLabel="Delivery PIN code"
            accessibilityLabelledBy="pin-label"
            accessibilityHint={d.status === 'invalid' ? d.message ?? undefined : undefined}
            value={st.pin}
            onChangeText={(v) => checkout?.setPin(v)}
            keyboardType="number-pad"
            autoComplete="postal-code"
            textContentType="postalCode"
            maxLength={6}
            returnKeyType="done"
            onSubmitEditing={() => void checkout?.checkDelivery()}
            style={{
              minWidth: 120,
              minHeight: 52,
              borderRadius: 12,
              borderWidth: 1.5,
              borderColor: d.status === 'invalid' ? colors.danger : colors.border,
              backgroundColor: colors.surface,
              color: colors.text,
              paddingHorizontal: 12,
              fontFamily: F.mono,
              fontSize: 18,
              letterSpacing: 1.5,
            }}
          />
          <Button label={d.status === 'checking' ? 'Checking…' : 'Check'} kind="secondary" loading={d.status === 'checking'} disabled={!st.pin} onPress={() => void checkout?.checkDelivery()} />
        </View>
        <Txt variant="caption" tone="muted">
          Only the sample address can be selected in this preview. Other PINs show whether they’d be served.
        </Txt>
      </View>
      <View accessibilityLiveRegion="polite">
        {d.status === 'checking' ? <Txt tone="secondary">Checking delivery to {st.pin}…</Txt> : null}
        {d.status === 'serviceable' ? (
          <Txt variant="bodyStrong">
            ✓ Delivers to {st.pin} in about {d.service?.eta_days} days (sandbox estimate).
          </Txt>
        ) : null}
        {d.status === 'unsupported' ? <Banner tone="warning" title="Not delivered to this PIN" body={`${d.message} Choose the sample delivery address to continue.`} /> : null}
        {d.status === 'invalid' ? (
          <Txt variant="caption" tone="danger">
            {d.message}
          </Txt>
        ) : null}
        {d.status === 'error' ? (
          <Banner tone="danger" title="Delivery check failed" body={d.message ?? undefined}>
            <Button label="Retry" kind="secondary" onPress={() => void checkout?.checkDelivery()} style={{ marginTop: 6 }} />
          </Banner>
        ) : null}
      </View>
    </View>
  );
}

function PriceStep({ st, now }: { st: CheckoutState; now: number }) {
  const { checkout, placementState } = useCart();
  const q = st.quote;
  // After a rejected order, say plainly that no order was created.
  const review = placementState?.status === 'review' ? placementState.message : null;
  const blocker = checkout?.quoteBlocker() ?? null;
  const toCart = () => (router.canGoBack() ? router.back() : router.replace('/cart'));
  if (q.status === 'requesting') return <Txt tone="secondary">Getting your price…</Txt>;
  if (q.status === 'unknown') {
    return (
      <Banner tone="warning" title="Price not received" body={q.message ?? undefined}>
        <Button label="Retry" kind="secondary" onPress={() => void checkout?.retryQuote()} style={{ marginTop: 6 }} />
      </Banner>
    );
  }
  if (q.status === 'unavailable' || q.status === 'empty') {
    return (
      <Banner tone="danger" title="Your cart needs a change" body={q.message ?? undefined}>
        <Button label="Edit cart" kind="secondary" onPress={toCart} style={{ marginTop: 6 }} />
      </Banner>
    );
  }
  if ((q.status === 'ready' || q.status === 'expired') && q.data) return <QuoteReview quote={q.data} st={st} now={now} />;
  return (
    <View style={{ gap: 10 }}>
      {review || q.message ? (
        <Banner
          tone={q.status === 'error' ? 'danger' : 'warning'}
          title={review ? 'No order was created' : q.status === 'stale' ? 'Your cart changed' : q.status === 'error' ? 'Couldn’t price your cart' : 'Price cleared'}
          body={review ?? q.message ?? undefined}
        />
      ) : null}
      <Button
        label={q.status === 'stale' ? 'Get a new price' : q.status === 'error' ? 'Try again' : 'Get price'}
        disabled={!!blocker}
        accessibilityHint={blocker ?? undefined}
        onPress={() => void checkout?.requestQuote()}
      />
      <Txt variant="caption" tone="muted">
        {blocker ?? 'The server prices your confirmed cart for the sample address.'}
      </Txt>
    </View>
  );
}

function Row({ label, value, spoken, strong }: { label: string; value: string; spoken: string; strong?: boolean }) {
  return (
    <View accessible accessibilityLabel={`${label}, ${spoken}`} style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }}>
      <Txt variant={strong ? 'title' : 'body'} style={{ flexShrink: 1 }}>
        {label}
      </Txt>
      <Txt variant={strong ? 'title' : 'data'}>{value}</Txt>
    </View>
  );
}

function QuoteReview({ quote, st, now }: { quote: Quote; st: CheckoutState; now: number }) {
  const { colors } = useAppTheme();
  const { checkout, placementState } = useCart();
  const expired = st.quote.status === 'expired';
  const refreshBlocked = !!checkout?.quoteBlocker() || placementState?.status === 'sending';
  const review = placementState?.status === 'review' ? placementState.message : null;
  const mins = Math.ceil(Math.max(0, quoteExpiresInMs(quote, Math.max(now, Date.now()))) / 60000);
  const lineFor = (id: string) => st.quote.lines.find((l) => l.line_id === id);
  return (
    <View style={{ gap: 12 }}>
      {st.quote.priceChanges.length ? (
        <View style={{ gap: 6, padding: 12, borderRadius: 14, borderWidth: 1.5, borderColor: colors.warning }}>
          <Txt variant="bodyStrong" accessibilityRole="header">
            Prices changed since you added these items
          </Txt>
          {st.quote.priceChanges.map((c) => (
            <Txt key={c.lineId} accessibilityLabel={`${c.title}${c.option_label ? `, ${c.option_label}` : ''}, quantity ${c.quantity}: was ${spokenINR(c.estimatePaise)}, now ${spokenINR(c.quotedPaise)}`}>
              {c.title}
              {c.option_label ? ` · ${c.option_label}` : ''} (× {c.quantity}): {formatINR(c.estimatePaise)} → {formatINR(c.quotedPaise)}
            </Txt>
          ))}
          <Txt variant="caption" tone="muted">
            The total below uses the current prices.
          </Txt>
        </View>
      ) : null}
      <View style={{ gap: 6, opacity: expired ? 0.55 : 1 }}>
        {quote.allocations
          .filter((a) => a.component_key === 'item')
          .map((a) => {
            const l = lineFor(a.line_id);
            const label = `${l?.title ?? 'Item'}${l?.option_label ? ` · ${l.option_label}` : ''}${l ? ` × ${l.quantity}` : ''}`;
            return <Row key={a.line_id} label={label} value={formatINR(a.final_paise)} spoken={spokenINR(a.final_paise)} />;
          })}
        <View style={{ height: 1, backgroundColor: colors.border }} />
        <Row label="Subtotal" value={formatINR(quote.subtotal_paise)} spoken={spokenINR(quote.subtotal_paise)} />
        {quote.discount_paise ? <Row label="Discount" value={`−${formatINR(quote.discount_paise)}`} spoken={`minus ${spokenINR(quote.discount_paise)}`} /> : null}
        <Row label="Delivery (sandbox)" value={formatINR(quote.shipping_paise)} spoken={spokenINR(quote.shipping_paise)} />
        {quote.tax_paise ? <Row label="Taxes" value={formatINR(quote.tax_paise)} spoken={spokenINR(quote.tax_paise)} /> : null}
        <View style={{ height: 1.5, backgroundColor: colors.text }} />
        <Row label="Total" value={formatINR(quote.total_paise)} spoken={spokenINR(quote.total_paise)} strong />
      </View>
      {!quote.tax_paise ? (
        <Txt variant="caption" tone="muted">
          No taxes apply to this sandbox price.
        </Txt>
      ) : null}
      {expired ? (
        <Banner tone="warning" title="This price expired" body={review ?? `It expired at ${timeOf(quote.expires_at)}. Refresh it to see the current total.`}>
          <Button label="Refresh price" onPress={() => void checkout?.requestQuote()} disabled={refreshBlocked} style={{ marginTop: 6 }} />
        </Banner>
      ) : (
        <>
          <Txt tone="secondary">
            Price held until {timeOf(quote.expires_at)} · {mins <= 1 ? 'under a minute' : `${mins} min`} left
          </Txt>
          <Button label="Refresh price" kind="secondary" onPress={() => void checkout?.requestQuote()} disabled={refreshBlocked} />
          <PlaceOrder quote={quote} />
        </>
      )}
    </View>
  );
}

/** Relay 11: explicit sandbox order confirmation beside the reviewed total. */
function PlaceOrder({ quote }: { quote: Quote }) {
  const { colors } = useAppTheme();
  const { placement, placementState: p } = useCart();
  const blocker = placement ? placement.placeBlocker() : 'Orders aren’t available in this build.';
  const sending = p?.status === 'sending' && !p.message;
  useEffect(() => {
    if (sending) AccessibilityInfo.announceForAccessibility('Placing your sandbox order.');
  }, [sending]);
  return (
    <View style={{ gap: 10, padding: 14, borderRadius: 14, borderWidth: 1.5, borderColor: colors.text }}>
      <Txt variant="bodyStrong" accessibilityRole="header">
        Confirm your sandbox order
      </Txt>
      <Txt>
        This creates a test order record. <Txt variant="bodyStrong">No payment is collected and no kit ships.</Txt> The order stays payment pending.
      </Txt>
      {p?.status === 'error' && p.message ? <Banner tone="danger" title="Order not placed" body={p.message} /> : null}
      <View accessible accessibilityLabel={`Total, ${spokenINR(quote.total_paise)}`} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
        <Txt variant="title">Total</Txt>
        <Txt variant="title">{formatINR(quote.total_paise)}</Txt>
      </View>
      <Button
        label={sending ? 'Placing order…' : 'Place sandbox order'}
        loading={sending}
        disabled={!!blocker && !sending}
        accessibilityHint={blocker && !sending ? blocker : `Total ${spokenINR(quote.total_paise)}. Creates a test order; no payment is collected and no kit ships.`}
        onPress={() => void placement?.place()}
      />
      {blocker && !sending ? (
        <Txt variant="caption" tone="muted">
          {blocker}
        </Txt>
      ) : null}
    </View>
  );
}
