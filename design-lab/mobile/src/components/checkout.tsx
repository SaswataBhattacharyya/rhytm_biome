/**
 * App cart and checkout on one screen (same as the website): delivery
 * address, items with quantities, discount code, totals (prices include GST),
 * terms and Pay. Pay opens the payment on this screen; this build uses a test
 * payment sheet that collects no card or UPI details. After a successful
 * payment the order is placed and its confirmation opens.
 *
 * All response rules live in the shared CheckoutController and OrderPlacement.
 */
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AccessibilityInfo, Modal, Pressable, TextInput, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { MAX_LINE_QUANTITY, formatINR, lineEstimate, spokenINR, type CheckoutState } from '@rb-lab/shared';
import { useCart } from '../data/CartProvider';
import { useDaily } from '../data/DailyProvider';
import { F, useAppTheme } from '../theme/ThemeProvider';
import { AddressBook } from './addressBook';
import { MicrobeLoading } from './MicrobeLoading';
import { OrderRecovery } from './orders';
import { Banner, Button, Card, Txt } from './ui';

export function CheckoutContent() {
  const { backend, ctrl, state, checkout, checkoutState, checkoutBackend } = useCart();
  const { session } = useDaily();
  useFocusEffect(
    useCallback(() => {
      if (ctrl && session.status === 'signedIn' && ctrl.state.cart && !ctrl.state.op) void ctrl.reload();
    }, [ctrl, session.status]),
  );
  // Signing in from the cart can race the first load; reload once the session is back.
  useEffect(() => {
    if (session.status === 'signedIn' && ctrl && ctrl.state.error && !ctrl.state.cart) void ctrl.open();
  }, [session.status, ctrl]);
  if (!backend || !checkoutBackend) return <Banner title="Cart isn’t available" body="The cart service isn’t configured for this build." />;
  if (session.status !== 'signedIn') {
    return (
      <Card>
        <Txt>{session.status === 'expired' ? 'Your session ended. Sign in again to see your cart.' : 'Sign in to see your cart. It’s saved to your account on web and Android.'}</Txt>
        <Button label="Sign in" onPress={() => router.push({ pathname: '/sign-in', params: { next: '/cart' } })} />
      </Card>
    );
  }
  const cart = state?.cart ?? null;
  if (!cart || !checkout || !checkoutState) {
    return state?.error ? (
      <Banner tone="danger" title="Couldn’t load your cart" body={state.error}>
        <Button label="Try again" kind="secondary" onPress={() => void ctrl?.open()} style={{ marginTop: 6 }} />
      </Banner>
    ) : (
      <MicrobeLoading size="large">Loading your cart…</MicrobeLoading>
    );
  }
  if (!cart.items.length) {
    return (
      <View style={{ gap: 12 }}>
        <OrderRecovery />
        <CartNotices />
        <Card>
          <Txt>Your cart is empty.</Txt>
          <Button label="Browse tests" onPress={() => router.push({ pathname: '/explore', params: { section: 'tests' } })} />
          <Button label="Browse products" kind="secondary" onPress={() => router.push({ pathname: '/explore', params: { section: 'products' } })} />
        </Card>
      </View>
    );
  }
  const d = checkoutState.delivery;
  return (
    <View style={{ gap: 14 }}>
      <OrderRecovery />
      <CartNotices />
      <Card>
        <Txt variant="title" accessibilityRole="header">Delivery address</Txt>
        <AddressBook st={checkoutState} inCart />
        {d.status === 'serviceable' ? <Txt variant="bodyStrong">✓ Arrives in about {d.service?.eta_days} days to PIN {checkoutState.pin}.</Txt> : null}
        {d.status === 'unsupported' || d.status === 'error' ? <Banner tone="warning" title="Delivery check" body={d.message ?? undefined} /> : null}
      </Card>
      <Card>
        <Txt variant="title" accessibilityRole="header">Order summary</Txt>
        <OrderSummary st={checkoutState} />
      </Card>
    </View>
  );
}

function CartNotices() {
  const { ctrl, state } = useCart();
  const op = state?.op ?? null;
  return (
    <>
      {op?.status === 'unknown' ? (
        <Banner tone="warning" title="Not confirmed yet" body={op.message ?? undefined}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
            <Button label="Try again" kind="secondary" onPress={() => void ctrl?.retry()} />
            <Button label="Check cart" kind="quiet" onPress={() => void ctrl?.discard()} />
          </View>
        </Banner>
      ) : null}
      {state?.conflict ? (
        <Banner tone="warning" title="Your cart changed somewhere else"
          body={state.conflict.change.type === 'remove' ? `We loaded the latest cart. Remove ${state.conflict.change.item.title} now?` : `We loaded the latest cart. Set ${state.conflict.change.item.title} to ${state.conflict.change.quantity}?`}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
            <Button label={state.conflict.change.type === 'remove' ? 'Remove' : 'Apply'} kind="secondary" onPress={() => void ctrl?.reapply()} />
            <Button label="Keep latest" kind="quiet" onPress={() => ctrl?.dismissConflict()} />
          </View>
        </Banner>
      ) : null}
    </>
  );
}

function Row({ label, value, strong, tone }: { label: string; value: string; strong?: boolean; tone?: 'success' | 'muted' }) {
  return (
    <View accessible accessibilityLabel={`${label}, ${value}`} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
      <Txt variant={strong ? 'title' : 'body'} style={{ flexShrink: 1 }}>{label}</Txt>
      <Txt variant={strong ? 'title' : 'body'} tone={tone}>{value}</Txt>
    </View>
  );
}

function OrderSummary({ st }: { st: CheckoutState }) {
  const { colors } = useAppTheme();
  const { ctrl, state, checkout, placement, placementState } = useCart();
  const cart = state?.cart ?? null;
  const op = state?.op ?? null;
  const q = st.quote;
  const review = placementState?.status === 'review' ? placementState.message : null;
  const blocker = checkout?.quoteBlocker() ?? null;
  const auto = (q.status === 'idle' || q.status === 'stale' || q.status === 'expired') && !blocker && !review && !op;
  useEffect(() => {
    if (auto) void checkout?.requestQuote();
  }, [auto, checkout, st.version]);
  const quote = q.status === 'ready' && q.data ? q.data : null;
  useEffect(() => {
    if (quote) AccessibilityInfo.announceForAccessibility(`Total ${spokenINR(quote.total_paise)}`);
  }, [quote?.total_paise]); // eslint-disable-line react-hooks/exhaustive-deps
  const [agreed, setAgreed] = useState(false);
  const [nudge, setNudge] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const [codeOpen, setCodeOpen] = useState(!!st.coupon);
  const [code, setCode] = useState(st.coupon ?? '');
  if (!cart) return null;
  const updating = q.status === 'requesting' || !!op || auto;
  const placing = placementState?.status === 'sending';
  const placeBlocker = placement ? placement.placeBlocker() : 'Orders aren’t available right now.';
  const lineFinal = (id: string) => quote?.allocations.find((a) => a.line_id === id && a.component_key === 'item')?.final_paise;
  const pay = () => {
    setPayError(null);
    if (!st.addressSelected) return setNudge('Choose a delivery address first.');
    if (!agreed) return setNudge('Please accept the terms to continue.');
    if (!quote || updating) return setNudge('Your total is still updating. Try again in a moment.');
    if (placeBlocker) return setNudge(placeBlocker);
    setNudge(null);
    setSheet(true);
  };
  const step = (label: string, glyph: string, off: boolean, onPress: () => void) => (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: off }} disabled={off} onPress={onPress}
      style={({ pressed }) => ({ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', opacity: off ? 0.35 : pressed ? 0.7 : 1 })}>
      <Txt variant="title">{glyph}</Txt>
    </Pressable>
  );
  const applied = !!quote && quote.discount_paise > 0;
  const couponMsg = quote?.coupon_messages[0] ?? '';
  return (
    <View style={{ gap: 14 }}>
      {cart.items.map((l) => {
        const name = l.option_label ? `${l.title}, ${l.option_label}` : l.title;
        const busy = op?.change.lineId === l.line_id;
        const qty = busy && op?.change.type === 'put' ? op.change.quantity : l.quantity;
        return (
          <View key={l.line_id} style={{ flexDirection: 'row', gap: 10, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: colors.border, opacity: busy ? 0.55 : 1 }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Txt variant="bodyStrong">{l.title}</Txt>
              {l.option_label ? <Txt variant="caption" tone="muted">{l.option_label}</Txt> : null}
              <Txt variant="caption" tone="muted">{formatINR(l.unit_price_paise)} each</Txt>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 6 }}>
              <Txt variant="bodyStrong">{formatINR(lineFinal(l.line_id) ?? lineEstimate(l))}</Txt>
              <View accessibilityLabel={`Quantity for ${name}`} style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: colors.border, borderRadius: 12 }}>
                {step(l.quantity <= 1 ? `Remove ${name}` : `Decrease quantity of ${name}`, l.quantity <= 1 ? '×' : '−', !!op || placing,
                  () => void (l.quantity <= 1 ? ctrl?.remove(l.line_id) : ctrl?.setQuantity(l.line_id, l.quantity - 1)))}
                <Txt variant="bodyStrong" accessibilityLiveRegion="polite" style={{ minWidth: 22, textAlign: 'center' }}>{qty}</Txt>
                {step(`Increase quantity of ${name}`, '+', !!op || placing || l.quantity >= MAX_LINE_QUANTITY, () => void ctrl?.setQuantity(l.line_id, l.quantity + 1))}
              </View>
            </View>
          </View>
        );
      })}

      {codeOpen ? (
        <View style={{ gap: 6 }}>
          <Txt variant="label">Discount code</Txt>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TextInput accessibilityLabel="Discount code" value={code} onChangeText={(v) => setCode(v.toUpperCase())} autoCapitalize="characters" autoCorrect={false} maxLength={24}
              editable={q.status !== 'requesting'}
              style={{ flex: 1, minHeight: 48, borderRadius: 12, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.surface, color: colors.text, paddingHorizontal: 12, fontFamily: F.mono, fontSize: 16, letterSpacing: 1 }} />
            {st.coupon && applied ? (
              <Button label="Remove" kind="secondary" onPress={() => { setCode(''); void checkout?.setCoupon(null); }} />
            ) : (
              <Button label="Apply" kind="secondary" disabled={!code.trim() || q.status === 'requesting'} onPress={() => void checkout?.setCoupon(code || null)} />
            )}
          </View>
          {couponMsg ? <Txt variant="caption" tone={applied ? 'success' : 'danger'} accessibilityLiveRegion="polite">{couponMsg}</Txt> : null}
        </View>
      ) : (
        <Pressable accessibilityRole="button" onPress={() => setCodeOpen(true)} style={{ minHeight: 44, justifyContent: 'center' }}>
          <Txt variant="bodyStrong">Have a discount code?</Txt>
        </Pressable>
      )}

      {q.status === 'unknown' || q.status === 'error' || q.status === 'unavailable' || q.status === 'empty' || review ? (
        <Banner tone="warning" title="We couldn’t work out your total" body={review ?? q.message ?? undefined}>
          {q.status === 'unavailable' || q.status === 'empty' ? null : (
            <Button label="Try again" kind="secondary" onPress={() => void (q.status === 'unknown' ? checkout?.retryQuote() : checkout?.requestQuote())} style={{ marginTop: 6 }} />
          )}
        </Banner>
      ) : null}

      <View style={{ gap: 6, opacity: updating ? 0.6 : 1 }}>
        <Row label="Subtotal" value={formatINR(quote?.subtotal_paise ?? cart.items.reduce((n, l) => n + lineEstimate(l), 0))} />
        {quote?.discount_paise ? <Row label={`Discount${st.coupon ? ` (${st.coupon})` : ''}`} value={`−${formatINR(quote.discount_paise)}`} tone="success" /> : null}
        <Row label="Delivery" value={quote ? (quote.shipping_paise ? formatINR(quote.shipping_paise) : 'Free') : st.addressSelected ? 'Calculating…' : 'Add an address'} tone={quote ? undefined : 'muted'} />
        <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 4 }} />
        <Row label="Total" value={quote ? formatINR(quote.total_paise) : '—'} strong />
        <Txt variant="caption" tone="muted">{quote?.tax_paise ? `Includes ${formatINR(quote.tax_paise)} GST` : 'Prices include GST'}</Txt>
      </View>

      <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: agreed }} onPress={() => { setAgreed(!agreed); if (!agreed) setNudge(null); }}
        style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start', minHeight: 44 }}>
        <View style={{ width: 22, height: 22, marginTop: 2, borderRadius: 6, borderWidth: 2, borderColor: agreed ? colors.action : colors.textSecondary, backgroundColor: agreed ? colors.action : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
          {agreed ? <Txt tone="onAction" style={{ fontSize: 14, lineHeight: 16 }}>✓</Txt> : null}
        </View>
        <Txt style={{ flex: 1 }}>I agree to the Terms of sale, Refund policy and Privacy policy.</Txt>
      </Pressable>
      {nudge ? <Txt tone="danger" accessibilityLiveRegion="polite">{nudge}</Txt> : null}
      {payError ? <Banner tone="danger" title="Payment didn’t go through" body={payError} /> : null}
      <Button label={placing ? 'Confirming your order…' : quote ? `Pay ${formatINR(quote.total_paise)}` : 'Pay'} loading={placing} onPress={pay} />
      <Txt variant="caption" tone="muted" style={{ textAlign: 'center' }}>UPI · Cards · Netbanking · Wallets · EMI</Txt>
      <Txt variant="caption" tone="muted" style={{ textAlign: 'center' }}>Test mode · no real money moves and no kit ships.</Txt>
      {quote ? (
        <TestPaymentSheet visible={sheet} amountPaise={quote.total_paise} onClose={() => setSheet(false)}
          onPaid={() => { setSheet(false); void placement?.place(); }}
          onFailed={(m) => { setSheet(false); setPayError(m); }} />
      ) : null}
    </View>
  );
}

const METHODS = [
  { key: 'upi', label: 'UPI', detail: 'Pay with Google Pay, PhonePe, Paytm, BHIM or any UPI app. Your UPI app opens to approve.' },
  { key: 'card', label: 'Cards', detail: 'Visa, Mastercard, RuPay and American Express debit and credit cards, with your bank’s OTP check.' },
  { key: 'netbanking', label: 'Netbanking', detail: 'All major Indian banks. You sign in on your bank’s page and come back here.' },
  { key: 'wallet', label: 'Wallets', detail: 'Popular wallets such as Paytm, PhonePe and Amazon Pay.' },
  { key: 'emi', label: 'EMI', detail: 'Card EMI and pay-later options, where your bank or provider offers them.' },
] as const;

function TestPaymentSheet({ visible, amountPaise, onClose, onPaid, onFailed }: { visible: boolean; amountPaise: number; onClose: () => void; onPaid: () => void; onFailed: (m: string) => void }) {
  const { colors } = useAppTheme();
  const [method, setMethod] = useState<(typeof METHODS)[number]['key']>('upi');
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (!visible) setBusy(false); }, [visible]);
  const current = METHODS.find((m) => m.key === method)!;
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={() => { if (!busy) onClose(); }}>
      <Pressable accessibilityLabel="Close payment" onPress={() => { if (!busy) onClose(); }} style={{ flex: 1, backgroundColor: 'rgba(10,20,22,0.5)' }} />
      <View style={{ backgroundColor: colors.canvas, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 18, gap: 14 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View>
            <Txt variant="caption" tone="muted">Rhythm Biome · Test payment</Txt>
            <Txt variant="heading">Pay {formatINR(amountPaise)}</Txt>
          </View>
          <Button label="Close" kind="quiet" disabled={busy} onPress={onClose} />
        </View>
        <View accessibilityRole="tablist" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {METHODS.map((m) => {
            const on = m.key === method;
            return (
              <Pressable key={m.key} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => setMethod(m.key)}
                style={{ minHeight: 40, paddingHorizontal: 14, justifyContent: 'center', borderRadius: 20, borderWidth: 1.5, borderColor: on ? colors.action : colors.border, backgroundColor: on ? colors.surfaceRaised : 'transparent' }}>
                <Txt variant={on ? 'bodyStrong' : 'body'}>{m.label}</Txt>
              </Pressable>
            );
          })}
        </View>
        <Txt>{current.detail}</Txt>
        <View style={{ padding: 12, borderRadius: 12, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.warning }}>
          <Txt variant="caption"><Txt variant="caption" style={{ fontFamily: F.semibold }}>Test mode.</Txt> The live payment form appears here once the payment account is connected. Choose an outcome to try the rest of checkout.</Txt>
        </View>
        <Button label={busy ? 'Processing…' : 'Simulate successful payment'} loading={busy} onPress={() => { setBusy(true); setTimeout(onPaid, 900); }} />
        <Button label="Simulate a failed payment" kind="quiet" disabled={busy} onPress={() => onFailed('The test payment failed. Nothing was charged, and you can try again.')} />
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingBottom: 6 }}>
          <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke={colors.textMuted} strokeWidth={2}><Rect x={5} y={11} width={14} height={10} rx={2} /><Path d="M8 11V8a4 4 0 0 1 8 0v3" /></Svg>
          <Txt variant="caption" tone="muted">We never store your card or UPI details</Txt>
        </View>
      </View>
    </Modal>
  );
}
