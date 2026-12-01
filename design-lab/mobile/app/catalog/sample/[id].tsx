/**
 * Optional sample-report viewer (Relay 12): the clearly labelled synthetic
 * sample layout for a test. Never a real or private report. "Back to the
 * test" and Android Back return to the matching test, also from a cold link
 * (this screen handles Back itself when there's no history).
 */
import { MicrobeLoading } from '../../../src/components/MicrobeLoading';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { BackHandler, Platform, Pressable, View } from 'react-native';
import { findStorefrontTest, includesTestIntro, isPreviewTestId, syntheticSample } from '@rb-lab/shared';
import { TestMotion } from '../../../src/components/TestMotion';
import { ReadError } from '../../../src/components/catalog';
import { Banner, Button, Card, Screen, Txt } from '../../../src/components/ui';
import { useCatalog, useCatalogRead } from '../../../src/data/CatalogProvider';

export default function SampleReportScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const testId = String(id ?? '');
  const { previewTests } = useCatalog();
  const previewRoute = isPreviewTestId(testId);
  const [state, retry] = useCatalogRead((s) => (previewRoute ? Promise.resolve(null) : s.getTest(testId)), `sample:${testId}`);
  const entry = state.s === 'ok' ? findStorefrontTest(state.data, testId, { preview: previewTests }) : null;
  const sample = entry?.family ? syntheticSample(entry.family) : null;

  const toTest = () => (router.canGoBack() ? router.back() : router.replace({ pathname: '/catalog/test/[id]', params: { id: testId } }));
  const toTests = () => router.replace({ pathname: '/explore', params: { section: 'tests' } });

  // Cold link: Android Back goes to the matching test (or the list if the test isn't available).
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (router.canGoBack()) return false;
      if (state.s === 'ok' && !entry) toTests();
      else router.replace({ pathname: '/catalog/test/[id]', params: { id: testId } });
      return true;
    });
    return () => sub.remove();
  }, [testId, state.s, entry]);

  return (
    <Screen header={false}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={entry ? `Back to ${entry.title}` : 'Back to the test'}
        onPress={toTest}
        hitSlop={8}
        style={{ minHeight: 48, justifyContent: 'center', alignSelf: 'flex-start' }}
      >
        <Txt variant="bodyStrong" tone="secondary">
          ‹ {entry ? entry.title : 'Test'}
        </Txt>
      </Pressable>
      {state.s === 'loading' ? (
        <MicrobeLoading size="large">Loading sample report…</MicrobeLoading>
      ) : null}
      {state.s === 'error' ? <ReadError message={state.message} onRetry={retry} what="this test" /> : null}
      {state.s === 'ok' && !entry ? (
        <Banner title="This test isn’t available" body="It may have been removed or isn’t published yet.">
          <Button label="See all tests" kind="secondary" onPress={toTests} style={{ marginTop: 8 }} />
        </Banner>
      ) : null}
      {entry && !sample ? (
        <Banner title="Sample report not available yet" body="An approved sample for this test will be added before launch.">
          <Button label="Back to the test" kind="secondary" onPress={toTest} style={{ marginTop: 8 }} />
        </Banner>
      ) : null}
      {entry && sample ? (
        <>
          <Txt variant="label" tone="secondary">
            Sample report
          </Txt>
          {includesTestIntro('report') && <TestMotion family={entry.family} entry="report" />}
          <Txt variant="display" accessibilityRole="header">
            {sample.title}
          </Txt>
          <Banner tone="warning" title="Synthetic sample" body={sample.notice} />
          <Card>
            {sample.sections.map((sec) => (
              <View key={sec.heading} style={{ gap: 2 }}>
                <Txt variant="heading" accessibilityRole="header">
                  {sec.heading}
                </Txt>
                <Txt tone="muted">{sec.body}</Txt>
              </View>
            ))}
          </Card>
          <Txt variant="caption" tone="muted">
            The sample PDF is available on the website preview.
          </Txt>
          <Button label="Back to the test" onPress={toTest} />
        </>
      ) : null}
    </Screen>
  );
}
