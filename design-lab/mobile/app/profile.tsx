/**
 * Profile (Relay 31). The same route from the drawer and Account → Profile.
 * Shows the signed-in identity, the profile timezone used for check-in dates
 * and the daily-logging consent, with sign-out. Display preferences live in
 * Settings. Guests are sent to sign in and return here.
 */
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { accountInitials } from '@rb-lab/shared';
import { Banner, Button, Card, Screen, Txt } from '../src/components/ui';
import { useDaily } from '../src/data/DailyProvider';
import { useAppTheme } from '../src/theme/ThemeProvider';

export default function Profile() {
  const daily = useDaily();
  const { colors } = useAppTheme();
  const { session, meta, queue, backend } = daily;
  const [busy, setBusy] = useState(false);
  if (session.status !== 'signedIn') {
    return (
      <Screen header={false} nativeHeader contentStyle={{ paddingTop: 16 }}>
        <Card>
          <Txt>Sign in to see your profile.</Txt>
          <Button label="Sign in" onPress={() => router.push({ pathname: '/sign-in', params: { next: '/profile' } })} />
        </Card>
      </Screen>
    );
  }
  return (
    <Screen header={false} nativeHeader contentStyle={{ paddingTop: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={{ width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceRaised, borderWidth: 1.5, borderColor: colors.textSecondary }}>
          <Txt variant="heading">{accountInitials(session.email)}</Txt>
        </View>
        <View style={{ flex: 1 }}>
          <Txt variant="heading">{session.email}</Txt>
          <Txt variant="caption" tone="muted">{backend.mode === 'connected' ? 'Synthetic pilot account' : 'Synthetic fixture account'}</Txt>
        </View>
      </View>
      <Card>
        <Txt variant="heading" accessibilityRole="header">Check-in dates</Txt>
        <Txt>{meta.timezone ? `Your check-ins use ${meta.timezone}.` : 'Your profile timezone hasn’t loaded yet.'}</Txt>
      </Card>
      <Card>
        <Txt variant="heading" accessibilityRole="header">Privacy and consent</Txt>
        <Txt>{meta.consent === 'granted' ? 'Synthetic daily logging is on.' : meta.consent === 'missing' ? 'Synthetic daily logging is off. Turn it on in Log.' : 'Daily logging consent is asked for in Log.'}</Txt>
        <Txt variant="caption" tone="muted">Reports are shown only to the account that ordered the kit. Support chat never shares account or report details.</Txt>
      </Card>
      <Card>
        <Txt variant="heading" accessibilityRole="header">Saved addresses</Txt>
        <Txt tone="muted">Choose or add delivery addresses at checkout. The website’s Account → Saved addresses manages the same list.</Txt>
      </Card>
      {queue.length ? <Banner tone="warning" title="Check-ins waiting to sync" body="Signing out removes check-ins that haven’t synced from this phone." /> : null}
      <Button label="Sign out" kind="secondary" loading={busy} onPress={async () => {
        setBusy(true);
        try { await daily.signOut(); router.replace('/'); } finally { setBusy(false); }
      }} />
    </Screen>
  );
}
