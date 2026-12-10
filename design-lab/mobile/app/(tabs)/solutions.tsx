/**
 * Solutions tab (relay/APP_STRUCTURE_PLAN.md). Every journey, listed once:
 * kit finder banner → For a specific need (the five personas; the first as a
 * large photo card) → Everyday wellness (the three programmes, two-column
 * photo grid) → Coming soon. No carousel, no icon row: those live on Home.
 */
import { router } from 'expo-router';
import { Image, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { PERSONAS, WELLNESS_PROGRAMMES } from '@rb-lab/shared';
import { KitFinderCard } from '../../src/components/home';
import { ComingSoonGroup, JourneyCard } from '../../src/components/journeys';
import { journeyHref } from '../../src/components/FeaturedBanner';
import { JourneyRows } from '../../src/components/solutions';
import { Screen, Txt } from '../../src/components/ui';
import { JOURNEY_ART } from '../../src/data/featured';
import { useAppTheme } from '../../src/theme/ThemeProvider';

export default function SolutionsScreen() {
  const first = PERSONAS[0];
  return (
    <Screen menu contentStyle={st.screen}>
      <Txt variant="display" accessibilityRole="header" style={st.pageTitle}>Solutions</Txt>
      <KitFinderCard compact />
      <View style={st.section}>
        <Txt variant="title" accessibilityRole="header" style={st.sectionTitle}>For a specific need</Txt>
        <JourneyCard slug={first.slug} title={first.title} description={first.description} from="solutions" />
        <JourneyRows group="personas" skip={1} />
      </View>
      <View style={st.section}>
        <Txt variant="title" accessibilityRole="header" style={st.sectionTitle}>Everyday wellness</Txt>
        <WellnessGrid />
      </View>
      <View style={st.section}><ComingSoonGroup /></View>
    </Screen>
  );
}

function WellnessGrid() {
  const { colors } = useAppTheme();
  const { width, fontScale } = useWindowDimensions();
  const columns = width < 340 || fontScale >= 1.3 ? 1 : 2;
  const gap = 12;
  const size = columns === 1 ? width - 32 : Math.floor((width - 32 - gap) / 2);
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }} testID="wellness-grid">
      {WELLNESS_PROGRAMMES.map((j) => {
        const art = JOURNEY_ART[j.slug];
        return (
          <Pressable key={j.slug} accessibilityRole="link" accessibilityLabel={`${j.title}. ${j.description}`}
            onPress={() => router.push(journeyHref(j.slug, undefined, 'solutions'))}
            style={({ pressed }) => [st.tile, { width: size, backgroundColor: colors.surface, borderColor: colors.border }, pressed && { opacity: 0.85 }]}
            testID={`wellness-${j.slug}`}>
            <View style={[st.tileArt, { height: Math.round(size * 0.62), backgroundColor: colors.surfaceRaised }]}>
              {art ? <Image source={art.image} style={st.fill} resizeMode="cover" accessibilityIgnoresInvertColors /> : null}
            </View>
            <View style={{ padding: 10, gap: 2 }}>
              <Txt variant="bodyStrong" style={{ fontSize: 15, lineHeight: 20 }}>{j.title}</Txt>
              <Txt variant="caption" tone="muted" style={{ fontSize: 12.5, lineHeight: 17 }} numberOfLines={3}>{j.description}</Txt>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const st = StyleSheet.create({
  screen: { gap: 16 },
  pageTitle: { fontSize: 26, lineHeight: 32 },
  section: { gap: 10, marginTop: 4 },
  sectionTitle: { fontSize: 20, lineHeight: 26 },
  tile: { borderWidth: 1, borderRadius: 16, overflow: 'hidden' },
  tileArt: { overflow: 'hidden' },
  fill: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
});
