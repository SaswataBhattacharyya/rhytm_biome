/**
 * Test detail (Relay 07 → 09 → 12). Same order as web: kit image, summary,
 * features, kit choice (or a single kit summary) with the price and Add kit
 * to cart; then what's in the kit, How this test works, specimen and
 * eligibility, who it's for and timing, and the sample report slot.
 * Preview-only tests (Relay 12) show "Not on sale yet" and never reach a
 * cart. Android Back returns to Explore → Tests; a cold link falls back there.
 */
import { TestMotion } from '../../../src/components/TestMotion';
import { MicrobeLoading } from '../../../src/components/MicrobeLoading';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import {
  FAMILY_ACCENT,
  FAMILY_LABEL,
  findStorefrontTest,
  formatINR,
  includesTestIntro,
  isPreviewTestId,
  isPurchasable,
  isSectionVisible,
  spokenINR,
  testDetailSections,
  visibleSections,
} from '@rb-lab/shared';
import { AddToCart, useScreenIntent } from '../../../src/components/cart';
import { GuideLink } from '../../../src/components/guide';
import { BackRow, KitImage, PreviewLabel, PurchaseNote, ReadError, TestFeatures } from '../../../src/components/catalog';
import { Banner, Button, Card, Screen, Txt } from '../../../src/components/ui';
import { useCatalog, useCatalogRead } from '../../../src/data/CatalogProvider';
import { kitGalleryMedia } from '../../../src/data/marketMedia';
import { useAppTheme } from '../../../src/theme/ThemeProvider';

export default function TestDetailScreen() {
  const { id, journey } = useLocalSearchParams<{ id: string; journey?: string }>();
  const testId = String(id ?? '');
  const { hidden, previewTests } = useCatalog();
  const { colors } = useAppTheme();
  const previewRoute = isPreviewTestId(testId);
  const [state, retry] = useCatalogRead((s) => (previewRoute ? Promise.resolve(null) : s.getTest(testId)), `test:${testId}`);
  const entry = state.s === 'ok' ? findStorefrontTest(state.data, testId, { preview: previewTests }) : null;
  const path = `/catalog/test/${testId}`;
  const [intent, clearIntent] = useScreenIntent(path, (i) => i.item.kind === 'test' && i.item.subject_id === testId);
  const [kitId, setKitId] = useState<string | null>(null);

  const p = entry?.presentation ?? null;
  const kits = entry?.test?.kit_available === false ? [] : p?.kits ?? [];
  const kit = kits.find((k) => k.id === kitId) ?? kits[0] ?? null;
  const accent = entry?.family ? FAMILY_ACCENT[entry.family] : undefined;
  const buy = entry ? isPurchasable(entry) : false;
  const toTests = () => router.replace({ pathname: '/explore', params: { section: 'tests' } });

  return (
    <Screen header={false}>
      <BackRow label="Tests" />
      {state.s === 'loading' ? (
        <MicrobeLoading size="large">Loading test…</MicrobeLoading>
      ) : null}
      {state.s === 'error' ? <ReadError message={state.message} onRetry={retry} what="this test" /> : null}
      {state.s === 'ok' && !entry ? (
        <Banner title="This test isn’t available" body="It may have been removed or isn’t published yet.">
          <Button label="See all tests" kind="secondary" onPress={toTests} style={{ marginTop: 8 }} />
        </Banner>
      ) : null}
      {entry ? (
        <>
          {/* Relay 30: the website's kit box mockup (journey cover when opened from a journey). */}
          <KitImage media={entry.test ? kitGalleryMedia(entry.title, entry.media, journey) : entry.media} title={entry.title} accent={accent} />
          <View style={{ gap: 6 }}>
            <Txt variant="label" tone="secondary">
              {entry.family ? `${FAMILY_LABEL[entry.family]} test` : 'Test'}
            </Txt>
            {includesTestIntro('catalogue') && <TestMotion family={entry.family} entry="catalogue" />}
            <Txt variant="display" accessibilityRole="header">
              {entry.title}
            </Txt>
            <PreviewLabel />
            {entry.previewOnly ? (
              <Banner title="Synthetic preview · not on sale yet" body="This page uses working labels pending owner review." />
            ) : p ? (
              <Txt variant="caption" tone="muted">
                Working labels · test details pending review.
              </Txt>
            ) : null}
            <Txt>{entry.summary}</Txt>
            <GuideLink />
            {p ? <TestFeatures features={p.features} /> : null}
          </View>

          {kits.length > 1 ? (
            <View accessibilityRole="radiogroup" accessibilityLabel="Choose a kit" style={{ gap: 8 }}>
              <Txt variant="label">Choose a kit</Txt>
              {kits.map((k) => {
                const checked = kit?.id === k.id;
                return (
                  <Pressable
                    key={k.id}
                    accessibilityRole="radio"
                    accessibilityState={{ checked }}
                    accessibilityLabel={`${k.label}. ${k.summary}`}
                    onPress={() => setKitId(k.id)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 12,
                      minHeight: 56,
                      paddingVertical: 8,
                      paddingHorizontal: 14,
                      borderRadius: 14,
                      borderWidth: checked ? 2 : 1.5,
                      borderColor: checked ? colors.textSecondary : colors.border,
                      backgroundColor: colors.surface,
                    }}
                  >
                    <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: colors.textSecondary, alignItems: 'center', justifyContent: 'center' }}>
                      {checked ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.textSecondary }} /> : null}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Txt variant="bodyStrong">{k.label}</Txt>
                      <Txt variant="caption" tone="muted">
                        {k.summary}
                      </Txt>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ) : kit ? (
            <Txt>
              <Txt variant="bodyStrong">{kit.label}</Txt> · {kit.summary}
            </Txt>
          ) : null}

          {buy && entry.test ? (
            <View style={{ gap: 6 }}>
              <Txt variant="title" accessibilityLabel={`Price ${spokenINR(entry.test.price_paise)}`}>
                {formatINR(entry.test.price_paise)}
              </Txt>
              <AddToCart
                item={{ kind: 'test', subject_id: entry.test.id, title: entry.test.title }}
                label="Add kit to cart"
                returnTo={path}
                intent={intent}
                clearIntent={clearIntent}
              />
            </View>
          ) : (
            <Banner
              title={entry.previewOnly ? 'Not on sale yet' : 'Kit unavailable'}
              body={entry.previewOnly ? 'No kit can be ordered for this test in the preview.' : 'This test is currently unavailable to order.'}
            >
              <Button label="See all tests" kind="secondary" onPress={() => (router.canGoBack() ? router.back() : toTests())} style={{ marginTop: 8 }} />
            </Banner>
          )}
          <Txt tone="muted">Specimen · {entry.specimen}</Txt>
          {buy ? <PurchaseNote /> : null}

          {kit ? (
            <Card>
              <Txt variant="heading" accessibilityRole="header">
                What’s in the {kit.label.toLowerCase()}
              </Txt>
              {kit.contents.map((c) => (
                <Txt key={c}>• {c}</Txt>
              ))}
            </Card>
          ) : null}

          {p ? (
            <Card>
              <Txt variant="heading" accessibilityRole="header">
                How this test works
              </Txt>
              {p.howItWorks.map((st, i) => (
                <View key={st.title} style={{ flexDirection: 'row', gap: 12 }} accessible accessibilityLabel={`Step ${i + 1}. ${st.title}. ${st.body}`}>
                  <View style={{ width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: accent ? `${accent}66` : colors.surfaceRaised }}>
                    <Txt variant="bodyStrong">{i + 1}</Txt>
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Txt variant="bodyStrong">{st.title}</Txt>
                    <Txt tone="muted">{st.body}</Txt>
                  </View>
                </View>
              ))}
            </Card>
          ) : null}

          {entry.test
            ? visibleSections(testDetailSections(entry.test), hidden).map((sec) => (
                <Card key={sec.id}>
                  <Txt variant="heading" accessibilityRole="header">
                    {sec.title}
                  </Txt>
                  {sec.body ? <Txt>{sec.body}</Txt> : null}
                  {sec.facts?.map((f) => (
                    <View key={f.label} style={{ gap: 2 }}>
                      <Txt variant="caption" tone="muted">
                        {f.label}
                      </Txt>
                      <Txt>{f.value}</Txt>
                    </View>
                  ))}
                </Card>
              ))
            : null}

          {p ? (
            <Card>
              <Txt variant="heading" accessibilityRole="header">
                Who it’s for and timing
              </Txt>
              {[
                ['Who it’s for', p.whoFor],
                ['Turnaround', p.turnaround],
              ].map(([l, v]) => (
                <View key={l} style={{ gap: 2 }}>
                  <Txt variant="caption" tone="muted">
                    {l}
                  </Txt>
                  <Txt>{v}</Txt>
                </View>
              ))}
            </Card>
          ) : null}

          {p && isSectionVisible('test.sample_report', hidden) ? (
            <Card>
              <Txt variant="heading" accessibilityRole="header">
                Sample report
              </Txt>
              {p.sample.kind === 'synthetic' ? (
                <>
                  <Txt>See how a report is laid out. This sample is synthetic and contains no real results.</Txt>
                  <Button label="View sample report" kind="secondary" onPress={() => router.push({ pathname: '/catalog/sample/[id]', params: { id: entry.id } })} />
                </>
              ) : (
                <Txt tone="muted">Sample report (PDF) not available yet. An approved sample will be added here before launch.</Txt>
              )}
            </Card>
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}
