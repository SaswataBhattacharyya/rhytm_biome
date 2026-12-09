/**
 * Relay 29 · native journey discovery, matching the Variant B website:
 * Personas and Wellness programs (shared PERSONAS / WELLNESS_PROGRAMMES), a
 * visible Marketplace entry, and the separate Coming soon group (Scalp,
 * Baby, Pets). Every card is one native link.
 */
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { PERSONAS, WELLNESS_PROGRAMMES } from '@rb-lab/shared';
import { COMING_SOON, COMING_SOON_JOURNEYS, JOURNEY_ART } from '../data/featured';
import { useAppTheme } from '../theme/ThemeProvider';
import { Chevron, journeyHref } from './FeaturedBanner';
import { Txt } from './ui';

export type JourneyGroup = 'personas' | 'wellness';

export const JOURNEY_GROUPS: Record<JourneyGroup, { title: string; lede: string; items: typeof PERSONAS }> = {
  personas: { title: 'Choose your persona', lede: 'Find a journey that fits your health concerns and lifestyle.', items: PERSONAS },
  wellness: { title: 'Wellness programs', lede: 'Explore gut, vaginal and skin testing with options for follow-up.', items: WELLNESS_PROGRAMMES },
};

/** Rounded photo with the website's staggered corners. */
export function JourneyPhoto({ slug, height, report = false }: { slug: string; height: number; report?: boolean }) {
  const { colors } = useAppTheme();
  const [failed, setFailed] = useState(false);
  const art = JOURNEY_ART[slug];
  return (
    <View style={[j.photo, { height, backgroundColor: colors.surfaceRaised }]}>
      {art && !failed ? (
        <Image source={art.image} style={[j.fill, report && j.report]} resizeMode="cover"
          onError={() => setFailed(true)} accessibilityIgnoresInvertColors />
      ) : null}
    </View>
  );
}

export function JourneyCard({ slug, title, description, from }: { slug: string; title: string; description: string; from?: string }) {
  const { colors } = useAppTheme();
  const soon = COMING_SOON_JOURNEYS.has(slug);
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${title}${soon ? ', coming soon' : ''}. ${description}`}
      onPress={() => router.push(journeyHref(slug, undefined, from))}
      style={({ pressed }) => [j.card, { backgroundColor: colors.surface, borderColor: colors.border }, pressed && j.pressed]}
      testID={`journey-${slug}`}
    >
      <JourneyPhoto slug={slug} height={150} />
      <View style={j.cardCopy}>
        {soon ? <SoonBadge /> : null}
        <Txt variant="heading">{title}</Txt>
        <Txt variant="caption" tone="muted">{description}</Txt>
      </View>
    </Pressable>
  );
}

export function JourneyGroupList({ group }: { group: JourneyGroup }) {
  const g = JOURNEY_GROUPS[group];
  return (
    <View style={{ gap: 12 }}>
      <Txt tone="muted">{g.lede}</Txt>
      {g.items.map((x) => <JourneyCard key={x.slug} slug={x.slug} title={x.title} description={x.description} from={group} />)}
    </View>
  );
}

export function SoonBadge() {
  const { colors } = useAppTheme();
  return (
    <View style={[j.badge, { borderColor: colors.textSecondary }]}>
      <Txt variant="label" tone="secondary" style={{ fontSize: 12, lineHeight: 16 }}>Coming soon</Txt>
    </View>
  );
}

/**
 * Find where to start: the three ways into the catalogue. On Home,
 * `onMarketplace` switches to Home's own Marketplace tab (Relay 30).
 */
export function FindWhereToStart({ onMarketplace }: { onMarketplace?: () => void } = {}) {
  const rows: { title: string; detail: string; href: Href; id: string }[] = [
    { id: 'personas', title: 'Choose your persona', detail: 'Find a journey that fits your health concerns and lifestyle.', href: { pathname: '/explore', params: { section: 'personas' } } },
    { id: 'wellness', title: 'Wellness programs', detail: 'Explore gut, vaginal and skin testing with options for follow-up.', href: { pathname: '/explore', params: { section: 'wellness' } } },
    { id: 'marketplace', title: 'Marketplace', detail: 'Kits, products and combos.', href: { pathname: '/explore', params: { section: 'marketplace' } } },
  ];
  return (
    <View style={{ gap: 10 }}>
      <Txt variant="title" accessibilityRole="header">Find where to start</Txt>
      {rows.map((r) => <StartRow key={r.id} {...r} onPress={r.id === 'marketplace' ? onMarketplace : undefined} />)}
    </View>
  );
}

function StartRow({ title, detail, href, id, onPress }: { title: string; detail: string; href: Href; id: string; onPress?: () => void }) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${title}. ${detail}`}
      onPress={onPress ?? (() => router.push(href))}
      style={({ pressed }) => [j.start, { backgroundColor: colors.surface, borderColor: colors.border }, pressed && j.pressed]}
      testID={`start-${id}`}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Txt variant="bodyStrong">{title}</Txt>
        <Txt variant="caption" tone="muted">{detail}</Txt>
      </View>
      <Chevron dir="right" color={colors.textSecondary} />
    </Pressable>
  );
}

/** Scalp, Baby and Pets, separate from the live catalogue. */
export function ComingSoonGroup() {
  const { colors } = useAppTheme();
  return (
    <View style={{ gap: 10 }}>
      <Txt variant="title" accessibilityRole="header">Coming soon</Txt>
      <View style={j.soonRow}>
        {COMING_SOON.map((c) => (
          <Pressable
            key={c.key}
            accessibilityRole="link"
            accessibilityLabel={`${c.title}, coming soon. ${c.caption}`}
            onPress={() => router.push(c.key === 'scalp' ? journeyHref('scalp-health', undefined, 'personas') : { pathname: '/journeys/soon/[kind]', params: { kind: c.key } })}
            style={({ pressed }) => [j.soon, { backgroundColor: colors.surface, borderColor: colors.border }, pressed && j.pressed]}
            testID={`soon-${c.key}`}
          >
            <View style={[j.soonArt, { backgroundColor: colors.surfaceRaised }]}>
              <Image source={c.image} style={[j.fill, c.report && j.report]} resizeMode="cover" accessibilityIgnoresInvertColors />
            </View>
            <Txt variant="bodyStrong" style={{ fontSize: 14 }}>{c.title}</Txt>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const j = StyleSheet.create({
  fill: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  photo: {
    overflow: 'hidden',
    borderTopLeftRadius: 24, borderTopRightRadius: 8, borderBottomRightRadius: 24, borderBottomLeftRadius: 8,
  },
  // Report covers are tall portraits with a white fade at the edge: scale up
  // from the top-left so the subject fills the frame (as on the website).
  report: { transform: [{ scale: 1.12 }], left: '6%' },
  card: { borderRadius: 22, borderWidth: 1, padding: 10, gap: 10 },
  cardCopy: { gap: 4, paddingHorizontal: 6, paddingBottom: 6, alignItems: 'flex-start' },
  pressed: { opacity: 0.85 },
  badge: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 2 },
  start: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 64, paddingVertical: 10, paddingHorizontal: 16, borderRadius: 18, borderWidth: 1 },
  soonRow: { flexDirection: 'row', gap: 10 },
  soon: { flex: 1, borderRadius: 18, borderWidth: 1, padding: 8, gap: 8, minHeight: 48 },
  soonArt: { height: 92, borderRadius: 12, overflow: 'hidden' },
});
