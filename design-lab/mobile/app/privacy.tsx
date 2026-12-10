/** Privacy & consent (same as the website's Account → Privacy & consent). */
import { router } from 'expo-router';
import { View } from 'react-native';
import { Button, Card, Screen, Txt } from '../src/components/ui';
import { useDaily } from '../src/data/DailyProvider';

const POINTS: readonly [string, string][] = [
  ['Reports', 'are shown only to the account that ordered the kit, and only after review and release.'],
  ['Daily check-ins', 'are stored only after you allow daily logging. Change it in Daily log.'],
  ['Support chat', 'never sends account or report details.'],
];

export default function Privacy() {
  const { meta } = useDaily();
  return (
    <Screen header={false} nativeHeader contentStyle={{ paddingTop: 16 }}>
      <Card>
        {POINTS.map(([b, rest]) => (
          <View key={b} style={{ flexDirection: 'row', gap: 8 }}>
            <Txt accessible={false}>•</Txt>
            <Txt style={{ flex: 1 }}><Txt variant="bodyStrong">{b}</Txt> {rest}</Txt>
          </View>
        ))}
        <Txt variant="caption" tone="muted">Daily logging is {meta.consent === 'granted' ? 'on' : 'off'}{meta.timezone ? ` · check-in dates use ${meta.timezone}` : ''}.</Txt>
      </Card>
      <Button label="Open Daily log" kind="secondary" onPress={() => router.push('/log')} />
    </Screen>
  );
}
