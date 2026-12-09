/**
 * Relay 31 · Account tab (native plan “Account”).
 *
 * Guests get a clear sign-in entry that returns here (or to the action that
 * brought them). Signed in: every current update (the same `careUpdates`
 * rules as Our Solutions, which shows the first two), then **Your care** —
 * Orders & deliveries, Kits & samples (registration and sample tracking),
 * Reports, Progress & retests — and **Your account** — Profile, Settings and
 * Help & information. Profile and Settings are the same routes as the menu.
 */
import { router, useFocusEffect, type Href } from 'expo-router';
import { useCallback } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { cartCount } from '@rb-lab/shared';
import { useCare } from '../data/CareProvider';
import { useCart } from '../data/CartProvider';
import { useDaily } from '../data/DailyProvider';
import { useAppTheme } from '../theme/ThemeProvider';
import { Chevron } from './FeaturedBanner';
import { UpdateCard } from './solutions';
import { Button, Card, Txt } from './ui';

function Row({ title, detail, href, testID }: { title: string; detail?: string; href: Href; testID?: string }) {
  const { colors } = useAppTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={detail ? `${title}. ${detail}` : title}
      onPress={() => router.push(href)} testID={testID}
      style={({ pressed }) => [a.row, { backgroundColor: colors.surface, borderColor: colors.border }, pressed && { opacity: 0.8 }]}>
      <View style={{ flex: 1, gap: 1 }}>
        <Txt variant="bodyStrong" style={{ fontSize: 15, lineHeight: 20 }}>{title}</Txt>
        {detail ? <Txt variant="caption" tone="muted" style={{ fontSize: 13, lineHeight: 18 }}>{detail}</Txt> : null}
      </View>
      <Chevron dir="right" color={colors.textSecondary} size={16} />
    </Pressable>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 8 }}>
      <Txt variant="heading" accessibilityRole="header" style={{ fontSize: 18, lineHeight: 23 }}>{title}</Txt>
      {children}
    </View>
  );
}

export function AccountContent() {
  const { session } = useDaily();
  const { updates, cached, snapshot, refresh } = useCare();
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));
  const { state: cart } = useCart();
  const signedIn = session.status === 'signedIn';

  if (!signedIn) {
    return (
      <View style={{ gap: 14 }}>
        <Card>
          <Txt variant="heading">{session.status === 'expired' ? 'Your session ended' : 'Sign in to your account'}</Txt>
          <Txt tone="muted">{session.status === 'expired'
            ? 'Sign in again to see your orders, kits, reports and check-ins.'
            : 'See your orders and deliveries, register a kit, follow your sample and read reviewed reports.'}</Txt>
          <Button label="Sign in" onPress={() => router.push({ pathname: '/sign-in', params: { next: '/account' } })}/>
        </Card>
        <Group title="Your account">
          <Row title="Settings" detail="Theme and motion" href="/settings" />
          <Row title="Help & information" detail="How it works, Science, FAQs & Support" href={{ pathname: '/help/[topic]', params: { topic: 'index' } }} />
        </Group>
      </View>
    );
  }

  const items = cartCount(cart?.cart ?? null);
  const kitsDetail = snapshot?.tests.length ? `${snapshot.tests.length} active` : 'Register a kit and follow your sample';
  return (
    <View style={{ gap: 18 }}>
      <Group title="Your updates">
        {updates.length ? updates.map((x) => <UpdateCard key={x.id} update={x} />) : (
          <Txt tone="muted">No updates right now. Orders, kits and reports will show here.</Txt>
        )}
        {cached ? <Txt variant="caption" tone="warning">Showing your last saved updates. Pull up again when you’re online.</Txt> : null}
        {items ? <Row title="Finish your order" detail={`${items} ${items === 1 ? 'item' : 'items'} in your cart`} href="/cart" /> : null}
      </Group>
      <Group title="Your care">
        <Row title="Orders & deliveries" detail="Order history and tracking" href="/orders" testID="account-orders" />
        <Row title="Kits & samples" detail={kitsDetail} href="/account-tests" testID="account-kits" />
        <Row title="Reports" detail="Reviewed reports, once released" href="/reports" testID="account-reports" />
        <Row title="Progress & retests" detail="Your check-ins over time" href="/progress" testID="account-progress" />
      </Group>
      <Group title="Your account">
        <Row title="Profile" detail={session.email ?? undefined} href="/profile" testID="account-profile" />
        <Row title="Settings" detail="Theme and motion" href="/settings" testID="account-settings" />
        <Row title="Help & information" detail="Chat with us, How it works, Science" href={{ pathname: '/help/[topic]', params: { topic: 'index' } }} testID="account-help" />
      </Group>
    </View>
  );
}

const a = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1 },
});
