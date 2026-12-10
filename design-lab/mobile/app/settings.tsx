/**
 * Profile and display settings. Light / Dark / System and Pause motion are UI
 * preferences stored locally; they contain no health data.
 */
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CARE_SCENARIOS, CART_FAULTS, CATALOG_SCENARIOS, CHECKOUT_FAULTS, ORDER_FAULTS, SCALP_REVIEW_NAME, CATALOG_SECTIONS, type CatalogSectionKey, type ThemePreference } from '@rb-lab/shared';
import { useCare } from '../src/data/CareProvider';
import { useCart } from '../src/data/CartProvider';
import { useCatalog } from '../src/data/CatalogProvider';
import { useDaily } from '../src/data/DailyProvider';
import { Button, Card, Chip, Txt, s } from '../src/components/ui';
import { useAppTheme } from '../src/theme/ThemeProvider';

// Debug logging controls exist only in debug builds; store builds don't bundle them.
const DebugSettings: (() => React.JSX.Element) | null = __DEV__ || process.env.EXPO_PUBLIC_RB_DEBUG === '1'
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  ? require('../src/debug/DebugSettings').DebugSettings
  : null;

const MODES: { id: ThemePreference; label: string }[] = [
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
  { id: 'system', label: 'System' },
];

export default function Settings() {
  const { pref, setPref, paused, setPaused, reducedMotion, reviewer, setReviewer, colors } = useAppTheme();
  const { scalpReviewAvailable, setScalpReviewEnabled } = useCart();
  const care = useCare();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView style={{ backgroundColor: colors.canvas }} contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: insets.bottom + 32 }}>
      <AccountCard />

      <Card>
        <Txt variant="heading" accessibilityRole="header">
          Theme
        </Txt>
        <View style={s.row} accessibilityRole="radiogroup" accessibilityLabel="Theme">
          {MODES.map((m) => (
            <Chip key={m.id} label={m.label} selected={pref === m.id} onPress={() => setPref(m.id)} />
          ))}
        </View>
      </Card>

      <Card>
        <Txt variant="heading" accessibilityRole="header">
          Motion
        </Txt>
        <Switch label="Pause decorative motion" checked={paused} onToggle={() => setPaused(!paused)} />
        <Txt variant="caption" tone="muted">
          {reducedMotion
            ? 'Your device asks for reduced motion, so illustrations stay still.'
            : 'Illustrations move gently. Turn on Pause, or reduce motion in system settings, to keep them still.'}
        </Txt>
      </Card>

      <Card>
        <Txt variant="heading" accessibilityRole="header">
          Reviewer tools
        </Txt>
        <Switch label="Reviewer mode" checked={reviewer} onToggle={() => setReviewer(!reviewer)} />
        {DebugSettings ? <DebugSettings /> : null}
        {reviewer && scalpReviewAvailable && (
          <>
            <Button kind="secondary" label={`Start sim2 · ${SCALP_REVIEW_NAME}`} onPress={() => {
              setScalpReviewEnabled(true);
              router.navigate('/account');
            }} />
            {/* Relay 31: sim3 (a released report) and competing updates use the same update rules as connected data. */}
            {CARE_SCENARIOS.map((sc) => (
              <Button key={sc.id} kind={care.scenario === sc.id ? 'primary' : 'secondary'} label={`Start ${sc.label}`}
                accessibilityHint={sc.detail} onPress={() => { care.setScenario(sc.id); router.navigate('/'); }} />
            ))}
            <Button kind="quiet" label="Exit simulation" onPress={() => { setScalpReviewEnabled(false); care.setScenario(null); }} />
          </>
        )}
        {reviewer ? <CatalogReviewTools /> : null}
        {reviewer ? <CartReviewTools /> : null}
        {reviewer ? <CheckoutReviewTools /> : null}
        {reviewer ? <OrderReviewTools /> : null}
        <Txt variant="caption" tone="muted">
          Shows synthetic state switchers on Home, Log and Reports, the deliberate empty-card check in Explore, and catalogue fixture scenarios and section switches. For design
          review only; also available with the link rhythmbiome-d0://?reviewer=1.
        </Txt>
      </Card>

      <Card>
        <Txt variant="heading" accessibilityRole="header">
          About this build
        </Txt>
        <Txt variant="caption" tone="muted">
          Rhythm Biome D0 design specimen · synthetic data only · nothing is sent to a server.
        </Txt>
        <Txt variant="data" tone="muted">
          {Constants.expoConfig?.android?.package ?? 'com.rhythmbiome.d0specimen'} · v{Constants.expoConfig?.version ?? '0.0.1'}
        </Txt>
      </Card>
    </ScrollView>
  );
}

/** Accessible on/off switch row (≥48dp). */
function Switch({ label, checked, onToggle }: { label: string; checked: boolean; onToggle: () => void }) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked }}
      accessibilityLabel={label}
      onPress={onToggle}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 }}
    >
      <View style={{ width: 48, height: 28, borderRadius: 14, padding: 3, backgroundColor: checked ? colors.action : colors.border }}>
        <View
          style={{
            width: 22,
            height: 22,
            borderRadius: 11,
            backgroundColor: checked ? colors.onAction : colors.surfaceRaised,
            transform: [{ translateX: checked ? 20 : 0 }],
          }}
        />
      </View>
      <Txt variant="bodyStrong" style={{ flexShrink: 1 }}>
        {label}
      </Txt>
    </Pressable>
  );
}

/** Relay 05: synthetic account, connection mode and sign-out (wipes this account's local data). */
function AccountCard() {
  const daily = useDaily();
  const [busy, setBusy] = useState(false);
  const { session, queue, backend, persistent } = daily;
  const signedIn = session.status === 'signedIn';
  const doSignOut = async () => {
    setBusy(true);
    try {
      await daily.signOut();
    } finally {
      setBusy(false);
    }
  };
  const confirmSignOut = () => {
    if (!queue.length) {
      void doSignOut();
      return;
    }
    const n = queue.length;
    Alert.alert(
      'Sign out and delete unsent check-ins?',
      `${n} check-in${n > 1 ? 's haven’t' : ' hasn’t'} reached your account yet. Signing out deletes ${n > 1 ? 'them' : 'it'} from this device.`,
      [
        { text: 'Stay signed in', style: 'cancel' },
        { text: 'Sign out', style: 'destructive', onPress: () => void doSignOut() },
      ],
    );
  };
  return (
    <Card>
      <Txt variant="heading" accessibilityRole="header">
        Account
      </Txt>
      <Txt variant="caption" tone="muted">
        {backend.mode === 'connected' ? `Connected · synthetic pilot (${backend.label})` : 'Fixture preview · not connected to an account'}
        {persistent ? '' : ' · secure storage unavailable'}
      </Txt>
      {signedIn ? (
        <>
          <Txt variant="bodyStrong">{session.email}</Txt>
          {queue.length ? (
            <Txt variant="caption" tone="muted">
              {queue.length} check-in{queue.length > 1 ? 's' : ''} waiting on this device
            </Txt>
          ) : null}
          <Button label="Your orders" kind="secondary" accessibilityHint="Sandbox orders placed with this account" onPress={() => router.push('/orders')} />
          <Button label="Sign out" kind="secondary" onPress={confirmSignOut} loading={busy} />
        </>
      ) : (
        <>
          <Txt tone="muted">
            {session.status === 'expired' ? `Session ended for ${session.email ?? 'your account'}.` : 'Not signed in.'}
          </Txt>
          <Button label="Sign in" onPress={() => router.push({ pathname: '/sign-in', params: { next: '/settings' } })} />
          {session.status === 'expired' ? (
            <Button label="Forget this account on this device" kind="quiet" onPress={confirmSignOut} loading={busy} />
          ) : null}
        </>
      )}
    </Card>
  );
}

/** Relay 07 reviewer-only catalogue controls (session only; not in ordinary navigation). */
function CatalogReviewTools() {
  const { scenario, setScenario, reviewerHidden, toggleHidden, testPreview, setTestPreview, published, publishedMode, checkPublished } = useCatalog();
  const cur = published.current;
  const last = published.applied[published.applied.length - 1];
  const readout = cur
    ? `Revision ${cur.revision} · ${publishedMode === 'connected' ? 'connected' : 'synthetic fixture'} · from ${published.origin}${published.stale ? ` · last check failed (${published.lastError})` : ''}${
        last?.propagationMs != null ? ` · applied ${Math.round(last.propagationMs / 1000)} s after publish` : ''
      }`
    : published.checking
      ? 'Checking…'
      : `Not loaded yet${published.lastError ? ` (${published.lastError})` : ''} · descriptions use the defaults`;
  return (
    <View style={{ gap: 10 }}>
      <Txt variant="label">Published section visibility (Relay 13)</Txt>
      <Txt variant="caption" accessibilityLiveRegion="polite">
        {readout}
      </Txt>
      <Button label={published.checking ? 'Checking…' : 'Check published settings now'} kind="secondary" onPress={checkPublished} disabled={published.checking} />
      <Txt variant="label">Six-test preview (Relay 12)</Txt>
      <View style={s.row} accessibilityRole="radiogroup" accessibilityLabel="Six-test preview">
        {(['auto', 'six', 'off'] as const).map((x) => (
          <Chip key={x} label={x === 'auto' ? 'auto (fixture on)' : x} selected={testPreview === x} onPress={() => setTestPreview(x)} />
        ))}
      </View>
      <Txt variant="label">Catalogue fixture scenario</Txt>
      <View style={s.row} accessibilityRole="radiogroup" accessibilityLabel="Catalogue fixture scenario">
        {CATALOG_SCENARIOS.map((x) => (
          <Chip key={x} label={x} selected={(scenario ?? 'sample') === x} onPress={() => setScenario(x === 'sample' ? null : x)} />
        ))}
      </View>
      <Txt variant="label">Reviewer override: also hide on this device (session only)</Txt>
      {(Object.keys(CATALOG_SECTIONS) as CatalogSectionKey[]).map((k) => (
        <Switch key={k} label={`Hide ${CATALOG_SECTIONS[k].name} (${k})`} checked={reviewerHidden.includes(k)} onToggle={() => toggleHidden(k)} />
      ))}
    </View>
  );
}

/** Relay 09 reviewer-only cart fault (fixture cart only; session only). */
function CartReviewTools() {
  const { backend, fault, setFault } = useCart();
  if (!backend || backend.mode !== 'fixture') return null;
  return (
    <View style={{ gap: 10 }}>
      <Txt variant="label">Cart fixture fault (resets the fixture cart)</Txt>
      <View style={s.row} accessibilityRole="radiogroup" accessibilityLabel="Cart fixture fault">
        {CART_FAULTS.map((x) => (
          <Chip key={x} label={x} selected={fault === x} onPress={() => setFault(x)} />
        ))}
      </View>
    </View>
  );
}

/** Relay 10 reviewer-only checkout fault (fixture checkout only; session only). */
function CheckoutReviewTools() {
  const { checkoutBackend, checkoutFault, setCheckoutFault } = useCart();
  if (!checkoutBackend || checkoutBackend.mode !== 'fixture') return null;
  return (
    <View style={{ gap: 10 }}>
      <Txt variant="label">Checkout fixture fault (clears the shown price)</Txt>
      <View style={s.row} accessibilityRole="radiogroup" accessibilityLabel="Checkout fixture fault">
        {CHECKOUT_FAULTS.map((x) => (
          <Chip key={x} label={x} selected={checkoutFault === x} onPress={() => setCheckoutFault(x)} />
        ))}
      </View>
    </View>
  );
}

/** Relay 11 reviewer-only order fault (fixture orders only; session only). */
function OrderReviewTools() {
  const { ordersBackend, orderFault, setOrderFault } = useCart();
  if (!ordersBackend || ordersBackend.mode !== 'fixture') return null;
  return (
    <View style={{ gap: 10 }}>
      <Txt variant="label">Order fixture fault (resets fixture orders)</Txt>
      <View style={s.row} accessibilityRole="radiogroup" accessibilityLabel="Order fixture fault">
        {ORDER_FAULTS.map((x) => (
          <Chip key={x} label={x} selected={orderFault === x} onPress={() => setOrderFault(x)} />
        ))}
      </View>
    </View>
  );
}
