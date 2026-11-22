/**
 * Android Account (Dashboard), opened from the header avatar (Relay 12,
 * plan 35). One next action, then grouped rows that open full screens: Your
 * orders, Your tests (not connected yet), Reports, Daily log, Progress and
 * Profile and display. Guests get Sign in (returning here) and can still
 * reach display settings.
 */
import { router, useFocusEffect, type Href } from 'expo-router';
import { useCallback } from 'react';
import { Pressable, View } from 'react-native';
import { NOT_CONNECTED_LABEL, PAYMENT_STATE_LABEL, accountNextAction, cartCount, formatINR, formatOrderDate, type NextActionKind } from '@rb-lab/shared';
import { useCart } from '../data/CartProvider';
import { useDaily } from '../data/DailyProvider';
import { useAppTheme } from '../theme/ThemeProvider';
import { Banner, Button, Card, Txt } from './ui';

const ACTION_ROUTE: Record<NextActionKind, (orderId?: string) => Href> = {
  'check-order': () => '/checkout',
  checkout: () => '/cart',
  'view-order': (id) => ({ pathname: '/orders/[id]', params: { id: id ?? '' } }),
  book: () => ({ pathname: '/explore', params: { section: 'tests' } }),
};

function Row({ title, detail, chip, onPress }: { title: string; detail: string; chip?: string; onPress: () => void }) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${detail}${chip ? `. ${chip}` : ''}`}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        minHeight: 64,
        paddingVertical: 10,
        paddingHorizontal: 14,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Txt variant="bodyStrong">{title}</Txt>
        <Txt variant="caption" tone="muted">
          {detail}
        </Txt>
      </View>
      {chip ? (
        <View style={{ borderWidth: 1, borderStyle: 'dashed', borderColor: colors.textMuted, borderRadius: 999, paddingHorizontal: 8 }}>
          <Txt variant="caption" tone="muted">
            {chip}
          </Txt>
        </View>
      ) : null}
      <Txt variant="heading" tone="muted" accessible={false} importantForAccessibility="no">
        ›
      </Txt>
    </Pressable>
  );
}

export function AccountContent() {
  const { session } = useDaily();
  const { state: cart, placementState, history, historyState, ordersBackend } = useCart();
  const signedIn = session.status === 'signedIn';
  useFocusEffect(
    useCallback(() => {
      if (history && signedIn) void history.loadFirst();
    }, [history, signedIn]),
  );

  if (!signedIn) {
    return (
      <View style={{ gap: 12 }}>
        <Card>
          <Txt>{session.status === 'expired' ? 'Your session ended. Sign in again to open your account.' : 'Sign in to see your orders, tests and check-ins.'}</Txt>
          <Button label="Sign in" onPress={() => router.push({ pathname: '/sign-in', params: { next: '/account' } })} />
          <Button label="Browse tests" kind="quiet" onPress={() => router.push({ pathname: '/explore', params: { section: 'tests' } })} />
        </Card>
        <Row title="Profile and display" detail="Theme, motion and reviewer tools." onPress={() => router.push('/settings')} />
      </View>
    );
  }

  const list = historyState?.list;
  const latest = list?.status === 'ready' ? (list.items[0] ?? null) : null;
  const next = accountNextAction({ attempt: placementState?.attempt ?? null, cartItems: cartCount(cart?.cart ?? null), latestOrder: latest });
  const orders = !ordersBackend
    ? 'Orders aren’t available in this build.'
    : !list || list.status === 'idle' || list.status === 'loading'
      ? 'Loading your orders…'
      : list.status === 'error'
        ? 'Couldn’t load your orders.'
        : latest
          ? `Latest: ${formatOrderDate(latest.created_at)} · ${formatINR(latest.total_paise)} · ${PAYMENT_STATE_LABEL[latest.payment_state]}`
          : 'No orders yet.';

  return (
    <View style={{ gap: 12 }}>
      <Txt variant="caption" tone="muted">
        Signed in as {session.email}
      </Txt>
      <Banner tone="info" title={next.title} body={next.body}>
        <Button label={next.label} onPress={() => router.push(ACTION_ROUTE[next.kind](latest?.id))} style={{ marginTop: 6 }} />
      </Banner>
      <Txt variant="heading" accessibilityRole="header">
        Your account
      </Txt>
      <Row title="Your orders" detail={orders} onPress={() => router.push('/orders')} />
      <Row title="Your tests" detail="Test steps after you order a kit." chip={NOT_CONNECTED_LABEL} onPress={() => router.push('/account-tests')} />
      <Row title="Reports" detail="Reviewed reports, once released." chip={NOT_CONNECTED_LABEL} onPress={() => router.push('/reports')} />
      <Row title="Daily log" detail="Your check-ins." onPress={() => router.push('/log')} />
      <Row title="Progress" detail="Your check-ins over time." onPress={() => router.push('/progress')} />
      <Row title="Profile and display" detail="Sign out, theme, motion and reviewer tools." onPress={() => router.push('/settings')} />
    </View>
  );
}
