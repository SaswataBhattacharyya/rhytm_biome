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
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { cartCount } from '@rb-lab/shared';
import { useCare } from '../data/CareProvider';
import { useCart } from '../data/CartProvider';
import { useDaily } from '../data/DailyProvider';
import { useProfile } from '../data/previewStores';
import { UserAvatar } from './avatar';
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
  const { session, signOut } = useDaily();
  const { colors } = useAppTheme();
  const profile = useProfile(session.status === 'signedIn' ? session.userId : null);
  const [busy, setBusy] = useState(false);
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
          <Row title="Help & Support" detail="Chat with us, FAQs, How it works" href={{ pathname: '/help/[topic]', params: { topic: 'support' } }} />
        </Group>
      </View>
    );
  }

  const items = cartCount(cart?.cart ?? null);
  const kitsDetail = snapshot?.tests.length ? `${snapshot.tests.length} active` : 'Register a kit and follow your sample';
  // Same menu, labels and order as the website's account sidebar (ACCOUNT_GROUPS).
  return (
    <View style={{ gap: 18 }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Profile" onPress={() => router.push('/profile')}
        style={({ pressed }) => [a.who, { backgroundColor: colors.surface, borderColor: colors.border }, pressed && { opacity: 0.85 }]}>
        <UserAvatar size={56} />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt variant="title" numberOfLines={1}>{profile.fullName || 'Welcome'}</Txt>
          <Txt variant="caption" tone="muted" numberOfLines={1}>{session.email}</Txt>
        </View>
        <Txt variant="label" tone="secondary">Edit</Txt>
      </Pressable>
      <Group title="Your updates">
        {updates.length ? updates.map((x) => <UpdateCard key={x.id} update={x} />) : (
          <Txt tone="muted">No updates right now. Orders, kits and reports will show here.</Txt>
        )}
        {cached ? <Txt variant="caption" tone="warning">Showing your last saved updates. Pull up again when you’re online.</Txt> : null}
        {items ? <Row title="Finish your order" detail={`${items} ${items === 1 ? 'item' : 'items'} in your cart`} href="/cart" /> : null}
      </Group>
      <Group title="Your care">
        <Row title="Orders & deliveries" detail="On the way, past orders and returns" href="/orders" testID="account-orders" />
        <Row title="Kits & samples" detail={kitsDetail} href="/account-tests" testID="account-kits" />
        <Row title="Reports" detail="Reviewed reports, once released" href="/reports" testID="account-reports" />
        <Row title="Progress & retests" detail="Your check-ins over time" href="/progress" testID="account-progress" />
        <Row title="Daily log" detail="How you feel today" href="/log" testID="account-log" />
      </Group>
      <Group title="Your account">
        <Row title="Profile" detail="Picture, details and saved addresses" href="/profile" testID="account-profile" />
        <Row title="Settings" detail="Theme and motion" href="/settings" testID="account-settings" />
        <Row title="Privacy & consent" detail="Who sees your reports and check-ins" href="/privacy" testID="account-privacy" />
        <Row title="Help & Support" detail="Chat with us, FAQs, How it works" href={{ pathname: '/help/[topic]', params: { topic: 'support' } }} testID="account-help" />
      </Group>
      <Button label="Sign out" kind="secondary" loading={busy} onPress={async () => {
        setBusy(true);
        try { await signOut(); router.replace('/'); } finally { setBusy(false); }
      }} />
    </View>
  );
}

const a = StyleSheet.create({
  who: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 18, borderWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1 },
});
