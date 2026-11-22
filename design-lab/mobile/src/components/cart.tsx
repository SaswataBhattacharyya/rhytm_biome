/**
 * Android cart UI (Relay 09): Add to cart beside the price, the Cart screen
 * body and the header cart button. Same states and copy as web:
 *   pending → "Adding…"; success only after the API confirms; no response →
 *   Try again (same request and idempotency key) or Check cart; conflict →
 *   latest cart loaded and the change offered again; unavailable size →
 *   disabled with the reason; signed out → one saved selection, sign in,
 *   confirm once on return.
 */
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { AccessibilityInfo, Pressable, View } from 'react-native';
import {
  MAX_LINE_QUANTITY,
  cartCount,
  cartEstimate,
  createIntent,
  formatINR,
  lineEstimate,
  returnPath,
  spokenINR,
  type CartIntent,
  type CartItemRef,
  type CartLine,
  type CartOp,
} from '@rb-lab/shared';
import { useCart } from '../data/CartProvider';
import { useDaily } from '../data/DailyProvider';
import { useAppTheme } from '../theme/ThemeProvider';
import { Banner, Button, Card, Skeleton, Txt } from './ui';

const itemText = (i: Pick<CartItemRef, 'title' | 'option_label'>) => (i.option_label ? `${i.title} · ${i.option_label}` : i.title);

/** Saved selection for this screen (path match), cleared by confirm or dismiss. */
export function useScreenIntent(path: string, matches: (i: CartIntent) => boolean): [CartIntent | null, () => void] {
  const { intents } = useCart();
  const [, rerender] = useState(0);
  const i = intents.get(); // read each render: expiry and clearing apply immediately
  const intent = i && returnPath(i.returnTo) === path && matches(i) ? i : null;
  const clear = useCallback(() => {
    intents.clear();
    rerender((n) => n + 1);
  }, [intents]);
  return [intent, clear];
}

export function AddToCart({
  item,
  label = 'Add to cart',
  unavailableReason,
  returnTo,
  intent,
  clearIntent,
}: {
  item: CartItemRef | null;
  /** "Add kit to cart" on test detail (Relay 12). */
  label?: string;
  unavailableReason?: string;
  returnTo: string;
  intent: CartIntent | null;
  clearIntent: () => void;
}) {
  const { backend, ctrl, state, intents } = useCart();
  const { session } = useDaily();
  const [localError, setLocalError] = useState<string | null>(null);
  if (!backend) return null;

  const signedIn = session.status === 'signedIn';
  const op = state?.op ?? null;
  const mine = (subject?: string) => !!item && subject === item.subject_id;
  const pending = op && mine(op.change.item.subject_id) ? op : null;
  const notice = state?.notice && mine(state.notice.subjectId) ? state.notice : null;
  const conflict = state?.conflict && mine(state.conflict.change.item.subject_id) ? state.conflict : null;

  const add = async (ref: CartItemRef) => {
    setLocalError(null);
    if (!signedIn || !ctrl) {
      const saved = createIntent(ref, returnTo, 'android');
      if (saved) intents.set(saved);
      router.push({ pathname: '/sign-in', params: { next: returnTo } });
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
    if (r.ok) AccessibilityInfo.announceForAccessibility('Added to your cart');
    else if (r.reason !== 'busy') AccessibilityInfo.announceForAccessibility(r.message);
  };

  if (intent && signedIn) {
    const ok = !!item && item.subject_id === intent.item.subject_id;
    return (
      <Card>
        <Txt variant="bodyStrong" accessibilityRole="header">
          Add {itemText(intent.item)} to your cart?
        </Txt>
        <Txt variant="caption" tone="muted">
          You chose this before signing in. Nothing has been added yet.
        </Txt>
        {!ok ? <Txt variant="caption" tone="warning">{unavailableReason ?? 'This selection is no longer available.'}</Txt> : null}
        <Button
          label={label}
          disabled={!ok || !!op}
          onPress={() => {
            clearIntent();
            if (item) void add(item);
          }}
        />
        <Button label="Not now" kind="secondary" onPress={clearIntent} />
      </Card>
    );
  }

  return (
    <View style={{ gap: 8 }}>
      <Button
        label={pending?.status === 'sending' ? 'Adding…' : label}
        loading={pending?.status === 'sending'}
        disabled={!item || !!op}
        accessibilityHint={!item ? unavailableReason : !signedIn ? 'You’ll sign in first, then confirm' : undefined}
        onPress={() => item && void add(item)}
      />
      {!item ? (
        <Txt variant="caption" tone="muted">
          {unavailableReason ?? 'Unavailable'}
        </Txt>
      ) : !signedIn ? (
        <Txt variant="caption" tone="muted">
          You’ll sign in first, then confirm.
        </Txt>
      ) : null}
      {pending?.status === 'unknown' ? (
        <Banner tone="warning" title="Not confirmed yet" body={`${pending.message} It may already be in your cart.`}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
            <Button label="Try again" kind="secondary" onPress={() => void ctrl?.retry()} />
            <Button label="Check cart" kind="quiet" onPress={() => void ctrl?.discard()} />
          </View>
        </Banner>
      ) : null}
      {conflict ? (
        <Banner tone="warning" title="Your cart changed" body={conflict.message}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
            <Button label="Add again" kind="secondary" onPress={() => void ctrl?.reapply()} />
            <Button label="Not now" kind="quiet" onPress={() => ctrl?.dismissConflict()} />
          </View>
        </Banner>
      ) : null}
      {notice && (notice.kind === 'added' || notice.kind === 'updated') ? (
        <Banner tone="success" title={notice.kind === 'added' ? 'Added to your cart' : `Your cart now has ${notice.quantity} of this`}>
          <Button label="View cart" kind="secondary" onPress={() => router.push('/cart')} style={{ marginTop: 6 }} />
        </Banner>
      ) : null}
      {notice && (notice.kind === 'unavailable' || notice.kind === 'max' || notice.kind === 'error') ? <Banner tone="danger" title="Couldn’t add this" body={notice.message} /> : null}
      {localError ? (
        <Banner tone="danger" title="Couldn’t open your cart" body={localError}>
          <Button label="Try again" kind="secondary" onPress={() => item && void add(item)} style={{ marginTop: 6 }} />
        </Banner>
      ) : null}
    </View>
  );
}

export function CartContent() {
  const { backend, ctrl, state, checkoutBackend } = useCart();
  const { session, backend: daily } = useDaily();
  useFocusEffect(
    useCallback(() => {
      if (ctrl && session.status === 'signedIn' && ctrl.state.cart && !ctrl.state.op) void ctrl.reload();
    }, [ctrl, session.status]),
  );

  if (!backend) return <Banner title="Cart isn’t available" body="The cart service isn’t configured for this build." />;
  if (session.status !== 'signedIn') {
    return (
      <Card>
        <Txt>{session.status === 'expired' ? 'Your session ended. Sign in again to see your cart.' : 'Sign in to see your cart. It’s saved to your account on web and Android.'}</Txt>
        <Button label="Sign in" onPress={() => router.push({ pathname: '/sign-in', params: { next: '/cart' } })} />
      </Card>
    );
  }
  const cart = state?.cart ?? null;
  const op = state?.op ?? null;
  const newPending = op && op.change.type === 'put' && op.change.isNew ? op.change : null;
  return (
    <View style={{ gap: 12 }}>
      <Txt variant="caption" tone="muted">
        {daily.mode === 'connected' ? `Connected · synthetic pilot (${backend.label})` : `Fixture preview · ${backend.label} · not connected to an account`}
      </Txt>
      {state?.status === 'opening' && !cart ? (
        <View accessibilityLabel="Loading your cart" accessibilityState={{ busy: true }} style={{ gap: 10 }}>
          <Skeleton height={72} />
          <Skeleton height={72} />
        </View>
      ) : null}
      {state?.error && !cart ? (
        <Banner tone="danger" title="Couldn’t load your cart" body={state.error}>
          <Button label="Try again" kind="secondary" onPress={() => void ctrl?.open()} style={{ marginTop: 6 }} />
        </Banner>
      ) : null}
      {op?.status === 'unknown' ? (
        <Banner tone="warning" title="Not confirmed yet" body={op.message ?? undefined}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
            <Button label="Try again" kind="secondary" onPress={() => void ctrl?.retry()} />
            <Button label="Check cart" kind="quiet" onPress={() => void ctrl?.discard()} />
          </View>
        </Banner>
      ) : null}
      {state?.conflict ? (
        <Banner
          tone="warning"
          title="Your cart changed somewhere else"
          body={
            state.conflict.change.type === 'remove'
              ? `We loaded the latest cart. Remove ${state.conflict.change.item.title} now?`
              : `We loaded the latest cart. Set ${state.conflict.change.item.title} to ${state.conflict.change.quantity}?`
          }
        >
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
            <Button label={state.conflict.change.type === 'remove' ? 'Remove' : 'Apply'} kind="secondary" onPress={() => void ctrl?.reapply()} />
            <Button label="Keep latest" kind="quiet" onPress={() => ctrl?.dismissConflict()} />
          </View>
        </Banner>
      ) : null}
      {cart && !cart.items.length && !newPending ? (
        <Card>
          <Txt>Your cart is empty.</Txt>
          <Button label="Browse tests" onPress={() => router.push({ pathname: '/explore', params: { section: 'tests' } })} />
          <Button label="Browse products" kind="secondary" onPress={() => router.push({ pathname: '/explore', params: { section: 'products' } })} />
        </Card>
      ) : null}
      {cart?.items.map((l) => <CartRow key={l.line_id} line={l} pending={op?.change.lineId === l.line_id ? op : null} disabled={!!op} />)}
      {newPending ? (
        <Card style={{ opacity: 0.7, borderStyle: 'dashed' }}>
          <Txt variant="bodyStrong">{newPending.item.title}</Txt>
          {newPending.item.option_label ? <Txt variant="caption" tone="muted">{newPending.item.option_label}</Txt> : null}
          <Txt variant="label" tone="secondary">
            {op?.status === 'unknown' ? 'Not confirmed yet' : 'Adding…'}
          </Txt>
        </Card>
      ) : null}
      {cart && (cart.items.length || newPending) ? (
        <Card>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }}>
            <Txt variant="bodyStrong">
              Estimated subtotal · {cartCount(cart)} {cartCount(cart) === 1 ? 'item' : 'items'}
            </Txt>
            <Txt variant="title" accessibilityLabel={`Estimated subtotal ${spokenINR(cartEstimate(cart))}`}>
              {formatINR(cartEstimate(cart))}
            </Txt>
          </View>
          {op ? (
            <Txt variant="label" tone="secondary" accessibilityLiveRegion="polite">
              Updating — the total refreshes when the change is confirmed.
            </Txt>
          ) : null}
          <Txt variant="caption" tone="muted">
            Estimate from the last confirmed prices. Delivery, any taxes and the final price are worked out at checkout. No payment is taken in this pilot.
          </Txt>
          {checkoutBackend ? (
            op || state?.conflict ? (
              <Txt variant="label" tone="secondary">
                Finish the change above before continuing to delivery.
              </Txt>
            ) : (
              <Button label="Continue to delivery" onPress={() => router.push('/checkout')} />
            )
          ) : null}
        </Card>
      ) : null}
    </View>
  );
}

function CartRow({ line, pending, disabled }: { line: CartLine; pending: CartOp | null; disabled: boolean }) {
  const { colors } = useAppTheme();
  const { ctrl } = useCart();
  const name = line.option_label ? `${line.title}, ${line.option_label}` : line.title;
  const qty = pending && pending.change.type === 'put' ? pending.change.quantity : line.quantity;
  const step = (label: string, glyph: string, off: boolean, onPress: () => void) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: off }}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => ({ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', opacity: off ? 0.35 : pressed ? 0.7 : 1 })}
    >
      <Txt variant="title">{glyph}</Txt>
    </Pressable>
  );
  return (
    <Card style={pending ? { opacity: 0.7, borderStyle: 'dashed' } : undefined}>
      <View style={{ gap: 2 }}>
        <Txt variant="bodyStrong">{line.title}</Txt>
        {line.option_label ? <Txt variant="caption" tone="muted">{line.option_label}</Txt> : null}
        <Txt variant="caption" tone="muted">
          {formatINR(line.unit_price_paise)} each · {line.kind === 'test' ? 'Kit' : 'Product'}
        </Txt>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <View accessibilityLabel={`Quantity for ${name}`} style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: colors.border, borderRadius: 12 }}>
          {step(`Decrease quantity of ${name}`, '−', disabled || line.quantity <= 1, () => void ctrl?.setQuantity(line.line_id, line.quantity - 1))}
          <Txt variant="data" accessibilityLabel={`Quantity ${qty}`} accessibilityLiveRegion="polite" style={{ minWidth: 28, textAlign: 'center' }}>
            {qty}
          </Txt>
          {step(`Increase quantity of ${name}`, '+', disabled || line.quantity >= MAX_LINE_QUANTITY, () => void ctrl?.setQuantity(line.line_id, line.quantity + 1))}
        </View>
        <Txt variant="data" accessibilityLabel={`Estimated line total ${spokenINR(lineEstimate(line))}`}>
          {formatINR(lineEstimate(line))}
        </Txt>
      </View>
      <Button label={`Remove`} kind="quiet" disabled={disabled} accessibilityHint={`Removes ${name} from your cart`} onPress={() => void ctrl?.remove(line.line_id)} />
      {pending ? (
        <Txt variant="label" tone="secondary" accessibilityLiveRegion="polite">
          {pending.status === 'sending' ? (pending.change.type === 'remove' ? 'Removing…' : `Updating to ${qty}…`) : 'Not confirmed yet'}
        </Txt>
      ) : null}
    </Card>
  );
}
