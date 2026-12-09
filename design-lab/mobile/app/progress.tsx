import { useIsFocused } from '@react-navigation/native';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { addDays, coverageOf, formatDay, localDateIn, type Progress } from '@rb-lab/shared';
import { MicrobeLoading } from '../src/components/MicrobeLoading';
import { Button, Banner, Card, Chip, Screen, Txt } from '../src/components/ui';
import { describeError, useDaily } from '../src/data/DailyProvider';

const ranges = [7, 14, 30];
type Result = { data: Progress } | { error: string };

function CheckInCoverage() {
  const { backend, manager, onlineTick } = useDaily();
  const focused = useIsFocused();
  const [days, setDays] = useState(7);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    if (!focused || !manager) return;
    let active = true;
    setResult(null);
    void manager.authorized(async (token) => {
      const profile = await backend.profile(token);
      const today = localDateIn(profile.timezone).date;
      return backend.progress(token, addDays(today, 1 - days), today);
    }).then(
      (data) => { if (active) setResult({ data }); },
      (error: unknown) => { if (active) setResult({ error: describeError(error).text }); },
    );
    return () => { active = false; };
  }, [attempt, backend, days, focused, manager, onlineTick]);

  const data = result && 'data' in result ? result.data : null;
  const coverage = data ? coverageOf(data) : null;

  return (
    <>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {ranges.map((range) => (
          <Chip key={range} label={`${range} days`} selected={range === days} onPress={() => setDays(range)} />
        ))}
      </View>
      <Card>
        <Txt variant="heading" accessibilityRole="header">Check-in coverage</Txt>
        {!result && <MicrobeLoading>Loading progress…</MicrobeLoading>}
        {result && 'error' in result && (
          <Banner tone="warning" title="Couldn’t load progress" body={result.error}>
            <Button label="Try again" kind="secondary" onPress={() => setAttempt((n) => n + 1)} />
          </Banner>
        )}
        {coverage && data && (
          <View style={{ gap: 12 }} accessibilityLiveRegion="polite">
            <Txt tone="muted">{formatDay(data.from)} – {formatDay(data.to)}</Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 }}>
              <Txt><Txt variant="bodyStrong">{coverage.complete}</Txt> complete</Txt>
              <Txt><Txt variant="bodyStrong">{coverage.partial}</Txt> partial</Txt>
              <Txt><Txt variant="bodyStrong">{coverage.missing}</Txt> missing</Txt>
            </View>
            <Txt tone="muted" variant="caption">
              {coverage.missing === coverage.expected
                ? 'No check-ins in this range. Start with today.'
                : 'Coverage reflects your saved check-ins.'}
            </Txt>
          </View>
        )}
        <Button label="Open daily log" kind="secondary" onPress={() => router.push('/log')} />
      </Card>
    </>
  );
}

export default function ProgressScreen() {
  const { session } = useDaily();
  const { from } = useLocalSearchParams<{ from?: string }>();
  return (
    <Screen header={false} nativeHeader contentStyle={{ paddingTop: 16 }}>
      {session.status === 'restoring' ? (
        <MicrobeLoading>Checking your session…</MicrobeLoading>
      ) : session.status === 'signedIn' ? (
        <CheckInCoverage key={session.userId} />
      ) : (
        <Card>
          <Txt>{session.status === 'expired' ? 'Sign in again to see your progress.' : 'Sign in to see your check-in coverage.'}</Txt>
          <Button label="Sign in" onPress={() => router.push({ pathname: '/sign-in', params: { next: '/progress' } })} />
        </Card>
      )}
      {/* Relay 31: retests are scheduled with the connected programme; until then this page says so. */}
      <Card>
        <Txt variant="heading" accessibilityRole="header">Retests</Txt>
        <Txt tone="muted">When your programme includes a follow-up test, its due date appears here.</Txt>
      </Card>
      {from === 'account' && (
        <Button label="Back to Account" kind="quiet" onPress={() => router.dismissTo('/account')} />
      )}
    </Screen>
  );
}
