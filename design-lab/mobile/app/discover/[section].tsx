/**
 * Personas and Wellness programs as full lists (Relay 30 Explore cards; kept
 * in Relay 31 for existing links). `/discover/marketplace` now opens the
 * Marketplace tab, keeping any `?filter=`.
 */
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { Pressable, View } from 'react-native';
import { Chevron } from '../../src/components/FeaturedBanner';
import { ComingSoonGroup, JOURNEY_GROUPS, JourneyGroupList } from '../../src/components/journeys';
import { type MarketFilter } from '../../src/components/marketplace';
import { Banner, Screen, Txt } from '../../src/components/ui';
import { useAppTheme } from '../../src/theme/ThemeProvider';

const FILTERS: readonly MarketFilter[] = ['all', 'kits', 'products', 'combos'];

export default function DiscoverSection() {
  const { section, filter } = useLocalSearchParams<{ section: string; filter?: string }>();
  const initial = FILTERS.find((f) => f === filter) ?? 'all';
  if (section === 'marketplace') return <Redirect href={{ pathname: '/marketplace', params: { filter: initial } }} />;
  return (
    <Screen header={false}>
      <BackToSolutions />
      {section === 'personas' || section === 'wellness' ? (
        <>
          <Txt variant="display" accessibilityRole="header">{JOURNEY_GROUPS[section].title}</Txt>
          <JourneyGroupList group={section} />
          <View style={{ marginTop: 10 }}><ComingSoonGroup /></View>
        </>
      ) : (
        <Banner title="This page isn’t available" body="Browse Solutions for current solutions." />
      )}
    </Screen>
  );
}

function BackToSolutions() {
  const { colors } = useAppTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Back"
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/solutions'))}
      hitSlop={8}
      style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start' }}
    >
      <Chevron dir="left" color={colors.textSecondary} size={18} />
      <Txt variant="bodyStrong" tone="secondary">Back</Txt>
    </Pressable>
  );
}
