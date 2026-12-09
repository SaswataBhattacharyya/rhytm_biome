/**
 * Relay 31 · Kit & sample status for one participant's test, opened from an
 * update on Our Solutions or Account (`?section=register|return|tracking`).
 *
 * - Connected pilot: registration posts the printed kit code to
 *   `/v1/me/tests/{id}/kit-activation`, and “I’ve sent my sample” posts to
 *   `/pickups`, each with an Idempotency-Key so a retry is safe. The shared
 *   updates refresh afterwards.
 * - sim2 (Scalp) keeps its interactive reviewer panel.
 * - sim3 / competing fixtures show the same status and guide links read-only.
 *
 * Registration and return link to the matching video guide.
 */
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { AccessibilityInfo, TextInput, View } from 'react-native';
import { SCALP_REVIEW_ORDER_ID, type CareTest, type CareTestStatus } from '@rb-lab/shared';
import { GuideLink } from '../../src/components/guide';
import { ScalpReviewPanel } from '../../src/components/ScalpReviewPanel';
import { Banner, Button, Card, Screen, Txt } from '../../src/components/ui';
import { useCare } from '../../src/data/CareProvider';
import { useCart } from '../../src/data/CartProvider';
import { useDaily } from '../../src/data/DailyProvider';
import { backOrReplace } from '../../src/navigation/back';
import { useAppTheme } from '../../src/theme/ThemeProvider';

const STEPS: { status: CareTestStatus; label: string }[] = [
  { status: 'dispatched', label: 'Kit on its way' },
  { status: 'delivered', label: 'Kit delivered' },
  { status: 'activated', label: 'Kit registered' },
  { status: 'sample_sent', label: 'Sample on its way to the lab' },
  { status: 'lab_received', label: 'Sample received' },
  { status: 'processing', label: 'Report being prepared' },
  { status: 'report_ready', label: 'Report released' },
];
const ORDER = STEPS.map((x) => x.status);
const FIXTURE_PREFIX = '00000000-0000-4000-8000-0000000053';

export default function CareStatus() {
  const { id } = useLocalSearchParams<{ id: string; section?: string }>();
  const { findTest } = useCare();
  const { scalpReview } = useCart();
  const test = findTest(String(id ?? ''));

  if (!test) {
    return (
      <Screen header={false}>
        <Banner tone="warning" title="Kit not found" body="It may belong to another account, or you may need to sign in again." />
        <Button label="Go to Account" onPress={() => router.replace('/account')} />
      </Screen>
    );
  }
  const scalp = test.order_id === SCALP_REVIEW_ORDER_ID && scalpReview;
  return (
    <Screen header={false}>
      <Button label="‹ Back" kind="quiet" style={{ alignSelf: 'flex-start' }} onPress={() => backOrReplace('/account')} />
      <Txt variant="caption" tone="muted">Order {test.order_number}</Txt>
      <Txt variant="display" accessibilityRole="header" style={{ fontSize: 24, lineHeight: 30 }}>{test.title}</Txt>
      <Txt tone="secondary">For {test.participant.key === 'self' ? 'you' : `your ${test.participant.label.toLowerCase()}`}</Txt>
      {scalp ? <ScalpReviewPanel review={scalp} /> : <TestPanel test={test} />}
      <Timeline status={test.status} />
      {/* sim3 / competing fixtures have no order record behind them. */}
      {test.id.startsWith(FIXTURE_PREFIX) ? null : (
        <Button label="Order details" kind="quiet" onPress={() => router.push({ pathname: '/orders/[id]', params: { id: test.order_id } })} />
      )}
    </Screen>
  );
}

function TestPanel({ test }: { test: CareTest }) {
  const { colors } = useAppTheme();
  const { manager } = useDaily();
  const { snapshot, refresh } = useCare();
  const connected = snapshot?.source === 'connected' && !test.id.startsWith(FIXTURE_PREFIX);
  const apiBase = process.env.EXPO_PUBLIC_RB_API_BASE?.replace(/\/$/, '');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const key = useRef(`${test.id}-${Date.now()}`);

  const post = async (path: string, body?: object) => {
    if (!apiBase || !manager) return;
    setBusy(true);
    setError(null);
    try {
      await manager.authorized(async (token) => {
        const res = await fetch(`${apiBase}/v1/me/tests/${test.id}/${path}`, {
          method: 'POST',
          // A JSON content type with no body is rejected by the API, so send it only with a body.
          headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}), 'Idempotency-Key': `${key.current}-${path}` },
          body: body ? JSON.stringify(body) : undefined,
        });
        if (!res.ok) {
          const json = await res.json().catch(() => null) as { error?: { message?: string } } | null;
          throw new Error(json?.error?.message ?? 'That didn’t go through. Try again.');
        }
      });
      refresh();
      AccessibilityInfo.announceForAccessibility('Saved');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That didn’t go through. Try again.');
    } finally {
      setBusy(false);
    }
  };

  if (test.status === 'dispatched' || test.status === 'delivered') {
    return (
      <Card>
        <Txt variant="heading" accessibilityRole="header">Register your kit</Txt>
        <Txt>Enter the code printed inside the box so the sample is linked to the right person.</Txt>
        <GuideLink anchor="register" />
        {connected ? (
          <>
            <TextInput accessibilityLabel="Kit code" value={code} onChangeText={(v) => { setCode(v); setError(null); }}
              autoCapitalize="characters" autoCorrect={false} placeholder="RB-XXXXXXXX" placeholderTextColor={colors.textMuted}
              style={{ minHeight: 48, color: colors.text, borderColor: colors.textSecondary, borderWidth: 1, borderRadius: 8, padding: 12, fontSize: 16 }} />
            {error ? <Txt tone="danger" accessibilityRole="alert">{error}</Txt> : null}
            <Button label="Register kit" loading={busy} disabled={code.trim().length < 6} onPress={() => post('kit-activation', { kit_code: code })} />
          </>
        ) : <Txt variant="caption" tone="muted">Reviewer fixture · registration is interactive in sim2 and in the connected pilot.</Txt>}
      </Card>
    );
  }
  if (test.status === 'activated') {
    return (
      <Card>
        <Txt variant="heading" accessibilityRole="header">Send your sample back</Txt>
        <Txt>Collect your sample, seal the pouch, then hand it over or post it. Confirm here once it’s on its way.</Txt>
        <GuideLink anchor="return" />
        {connected ? (
          <>
            {error ? <Txt tone="danger" accessibilityRole="alert">{error}</Txt> : null}
            <Button label="I’ve sent my sample" loading={busy} onPress={() => post('pickups')} />
          </>
        ) : null}
      </Card>
    );
  }
  if (test.status === 'report_ready' && test.report) {
    return (
      <Card>
        <Txt variant="heading" accessibilityRole="header">Your report is ready</Txt>
        <Button label="Read report" onPress={() => router.push({ pathname: '/reports/[id]', params: { id: test.report!.id, participant: test.participant.label } })} />
      </Card>
    );
  }
  const note = test.status === 'delayed'
    ? `The lab needs more time.${test.expected_by ? ` New estimate: ${test.expected_by}.` : ''} We’ll update this page.`
    : 'We’ll update this page when the next step happens.';
  return <Banner tone={test.status === 'delayed' ? 'warning' : 'info'} title={STEPS.find((x) => x.status === test.status)?.label ?? 'In progress'} body={note} />;
}

function Timeline({ status }: { status: CareTestStatus }) {
  const { colors } = useAppTheme();
  const reached = status === 'delayed' ? ORDER.indexOf('lab_received') : ORDER.indexOf(status);
  return (
    <Card style={{ gap: 6 }}>
      <Txt variant="heading" accessibilityRole="header">Progress</Txt>
      {STEPS.map((x, i) => {
        const done = i <= reached;
        const current = i === reached;
        return (
          <View key={x.status} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 30 }}
            accessible accessibilityLabel={`${x.label}${current ? ', current step' : done ? ', done' : ''}`}>
            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: done ? colors.textSecondary : 'transparent', borderWidth: 1.5, borderColor: colors.textSecondary }} />
            <Txt variant={current ? 'bodyStrong' : 'body'} tone={done ? 'text' : 'muted'}>{x.label}</Txt>
          </View>
        );
      })}
      {status === 'delayed' ? <Txt tone="warning">Results delayed</Txt> : null}
    </Card>
  );
}
