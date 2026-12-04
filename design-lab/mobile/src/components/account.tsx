import { router, useFocusEffect, type Href } from 'expo-router';
import { useCallback } from 'react';
import { Pressable, View } from 'react-native';
import { SCALP_REVIEW_ORDER_ID, SCALP_REVIEW_STEPS, accountNextAction, cartCount, type NextActionKind } from '@rb-lab/shared';
import { useCart } from '../data/CartProvider';
import { useDaily } from '../data/DailyProvider';
import { Button, Card, Txt } from './ui';

const ACTION_ROUTE: Record<NextActionKind, (orderId?: string) => Href> = {
  'check-order': () => '/checkout',
  checkout: () => '/cart',
  'view-order': (id) => ({ pathname: '/orders/[id]', params: { id: id ?? '' } }),
  book: () => ({ pathname: '/explore', params: { section: 'tests' } }),
};

function Row({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        justifyContent: 'center',
        minHeight: 48,
        paddingVertical: 6,
        opacity: pressed ? 0.65 : 1,
      })}
    >
      <Txt variant="bodyStrong">{title}</Txt>
    </Pressable>
  );
}

export function AccountContent() {
  const { session } = useDaily();
  const { state: cart, placementState, history, historyState, scalpReview } = useCart();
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
        <Button label="Profile and display" kind="quiet" onPress={() => router.push('/settings')} />
      </View>
    );
  }

  const list = historyState?.list;
  const latest = list?.status === 'ready' ? (list.items[0] ?? null) : null;
  const next = accountNextAction({ attempt: placementState?.attempt ?? null, cartItems: cartCount(cart?.cart ?? null), latestOrder: latest });
  const scalp = scalpReview && !placementState?.attempt ? SCALP_REVIEW_STEPS[scalpReview.step] : null;

  return (
    <View style={{ gap: 12 }}>
      <Card>
        <Txt variant="heading" accessibilityRole="header">{scalp?.title ?? next.title}</Txt>
        <Txt tone="muted">{scalp?.body ?? next.body}</Txt>
        <Button label={scalp ? 'View Scalp kit' : next.label}
          onPress={() => router.push(scalp ? ACTION_ROUTE['view-order'](SCALP_REVIEW_ORDER_ID) : ACTION_ROUTE[next.kind](latest?.id))} />
      </Card>
      <Card style={{ gap: 4 }}>
        <Txt variant="heading" accessibilityRole="header">Orders and tests</Txt>
        <Row title="Your orders" onPress={() => router.push('/orders')} />
        <Row title="Your tests" onPress={() => router.push('/account-tests')} />
        <Row title="Reports"
          onPress={() => router.push({ pathname: '/reports', params: { from: 'account' } })} />
      </Card>
      <Card style={{ gap: 4 }}>
        <Txt variant="heading" accessibilityRole="header">Check-ins</Txt>
        <Row title="Daily log" onPress={() => router.push('/log')} />
        <Row title="Progress" onPress={() => router.push({ pathname: '/progress', params: { from: 'account' } })} />
      </Card>
      <Txt variant="caption" tone="muted">Signed in as {session.email}</Txt>
      <Button label="Profile and display" kind="quiet" onPress={() => router.push('/settings')} />
    </View>
  );
}
