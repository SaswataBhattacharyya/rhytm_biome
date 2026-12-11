/**
 * Relay 31 · Our Solutions building blocks (native plan “Our Solutions”).
 *
 * - `UpdateCards`: up to two verified updates (shared `careUpdates` rules),
 *   each with one destination and its participant.
 * - `LogShortcut`: one “Log how you feel today” row; quiet “Logged today” or
 *   the real pending / retry state once saved. The form and history stay in Log.
 * - `SolutionIconRow`: approved solution icons with short labels (full names
 *   in accessibility labels), Personas first, then Wellness programs.
 * - `SolutionsCarousel`: the seven Variant B features in a sharp 3:2 frame with
 *   a preview of the next slide. Native paging with swipe, previous/next and a
 *   pause control. Auto-advances only while visible and idle; stops during a
 *   gesture, in the background, with a screen reader, Pause motion or reduced
 *   motion. Position survives leaving and returning to the tab.
 * - `JourneyRows`: compact Personas and Wellness lists.
 */
import { type Href, router, useFocusEffect, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo, AppState, Image, Pressable, ScrollView, StyleSheet, View, useWindowDimensions,
  type ImageSourcePropType, type NativeScrollEvent, type NativeSyntheticEvent,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import {
  FAMILY_ACCENT, LAUNCH_UPDATE_LIMIT, PERSONAS, WELLNESS_PROGRAMMES, localDateIn, type AccountUpdate, type UpdateTarget,
} from '@rb-lab/shared';
import { useCare } from '../data/CareProvider';
import { useDaily } from '../data/DailyProvider';
import { FEATURED, JOURNEY_ART, type NativeScene } from '../data/featured';
import { useAppTheme } from '../theme/ThemeProvider';
import { Chevron, journeyHref } from './FeaturedBanner';
import { mix, Txt } from './ui';
import type { ScrollViewRef } from '../types/refs';

export const AUTOPLAY_MS = 6000;

// ------------------------------------------------------------------ routing

export function updateHref(target: UpdateTarget): Href {
  switch (target.kind) {
    case 'test':
      return { pathname: '/care/[id]', params: { id: target.testId, section: target.section } };
    case 'order':
      return { pathname: '/orders/[id]', params: { id: target.orderId } };
    case 'report':
      return { pathname: '/reports/[id]', params: { id: target.reportId, participant: target.participant } };
    default:
      return '/cart';
  }
}

// ------------------------------------------------------------------ updates

export function UpdateCard({ update }: { update: AccountUpdate }) {
  const { colors } = useAppTheme();
  const tint = update.priority === 'report' ? mix(FAMILY_ACCENT.skin, colors.surface, 0.28)
    : update.priority === 'action' ? mix(FAMILY_ACCENT.gut, colors.surface, 0.22) : colors.surface;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${update.title}. ${update.detail}. ${update.label}`}
      onPress={() => router.push(updateHref(update.target))}
      style={({ pressed }) => [u.card, { backgroundColor: tint, borderColor: colors.border }, pressed && u.pressed]}
      testID={`update-${update.id}`}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Txt variant="bodyStrong" style={u.title}>{update.title}</Txt>
        <Txt variant="caption" tone="secondary" style={u.detail}>{update.detail}</Txt>
      </View>
      <View style={u.cta}>
        <Txt variant="label" style={u.ctaText}>{update.label}</Txt>
        <Chevron dir="right" color={colors.text} size={14} />
      </View>
    </Pressable>
  );
}

/** Launch updates for an eligible signed-in customer (Home shows one: the next step). */
export function UpdateCards({ limit = LAUNCH_UPDATE_LIMIT }: { limit?: number } = {}) {
  const { updates, cached, refresh } = useCare();
  // Re-read the connected projection whenever Our Solutions regains focus.
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));
  if (!updates.length) return null;
  const shown = updates.slice(0, limit);
  return (
    <View style={{ gap: 8 }} accessibilityLabel="Your updates">
      {shown.map((x) => <UpdateCard key={x.id} update={x} />)}
      {updates.length > shown.length || cached ? (
        <Pressable accessibilityRole="link" onPress={() => router.navigate('/account')} hitSlop={6}
          style={({ pressed }) => [u.more, pressed && u.pressed]} testID="updates-view-all">
          <Txt variant="label" tone="secondary">
            {cached ? 'Showing saved updates · ' : ''}{updates.length > shown.length ? `View all updates (${updates.length})` : 'View in Account'}
          </Txt>
        </Pressable>
      ) : null}
    </View>
  );
}

// ------------------------------------------------------------------ log shortcut

export function LogShortcut() {
  const { session, meta, reader, queue, dayTick } = useDaily();
  const { colors } = useAppTheme();
  const today = meta.timezone ? localDateIn(meta.timezone).date : null;
  useFocusEffect(useCallback(() => {
    if (reader && today) void reader.refresh(today);
  }, [reader, today]));
  if (session.status !== 'signedIn' || !today) return null;
  void dayTick;
  const pending = queue.find((q) => q.localDate === today);
  const saved = reader?.confirmed(today);
  const state = pending
    ? pending.state === 'conflict' ? 'Choose which check-in to keep' : 'Saved on this phone · waiting to sync'
    : saved ? 'Logged today' : null;
  const done = !pending && !!saved;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={state ? `Today’s check-in. ${state}` : 'Log how you feel today'}
      onPress={() => router.navigate('/log')}
      style={({ pressed }) => [u.card, { backgroundColor: done ? 'transparent' : colors.surface, borderColor: colors.border }, pressed && u.pressed]}
      testID="log-shortcut"
    >
      <View style={{ flex: 1, gap: 1 }}>
        <Txt variant="bodyStrong" style={u.title}>{done ? 'Logged today' : 'Log how you feel today'}</Txt>
        {state && !done ? <Txt variant="caption" tone={pending?.state === 'conflict' ? 'warning' : 'secondary'} style={u.detail}>{state}</Txt> : null}
      </View>
      {done ? (
        <Svg width={18} height={18} viewBox="0 0 18 18"><Path d="m4 9.5 3.2 3L14 5.5" stroke={colors.success} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
      ) : <Chevron dir="right" color={colors.textSecondary} size={16} />}
    </Pressable>
  );
}

// ------------------------------------------------------------------ icon row

const ICON_ART: Record<string, ImageSourcePropType> = {
  'intimate-health': require('../../assets/journey-icons/intimate-health.webp'),
  'glp-1-gut': require('../../assets/journey-icons/glp-1-gut.webp'),
  'high-protein-gut': require('../../assets/journey-icons/high-protein-gut.webp'),
  'scalp-health': require('../../assets/journey-icons/scalp-health.webp'),
  'acne-prone-skin': require('../../assets/journey-icons/acne-prone-skin.webp'),
  'gut-wellness': require('../../assets/journey-icons/gut-wellness.webp'),
  'vaginal-wellness': require('../../assets/journey-icons/vaginal-wellness.webp'),
  'skin-wellness': require('../../assets/journey-icons/skin-wellness.webp'),
};

/** The website's per-journey accents (globals.css [data-journey]). */
export const JOURNEY_ACCENT: Record<string, string> = {
  'intimate-health': FAMILY_ACCENT.vaginal,
  'vaginal-wellness': FAMILY_ACCENT.vaginal,
  'glp-1-gut': FAMILY_ACCENT.gut,
  'gut-wellness': FAMILY_ACCENT.gut,
  'high-protein-gut': '#E7A66C',
  'acne-prone-skin': FAMILY_ACCENT.skin,
  'skin-wellness': FAMILY_ACCENT.skin,
  'scalp-health': '#4F78AD',
};

const SHORT: Record<string, string> = {
  'intimate-health': 'Intimate', 'glp-1-gut': 'GLP-1 Gut', 'high-protein-gut': 'High Protein', 'scalp-health': 'Scalp',
  'acne-prone-skin': 'Acne', 'gut-wellness': 'Gut', 'vaginal-wellness': 'Vaginal', 'skin-wellness': 'Skin',
};

export function SolutionIcon({ slug, size = 30 }: { slug: string; size?: number }) {
  const { colors, theme } = useAppTheme();
  const accent = JOURNEY_ACCENT[slug] ?? FAMILY_ACCENT.gut;
  const ink = theme === 'dark' ? mix(accent, colors.text, 0.72) : mix('#B87333', colors.text, 0.78);
  return (
    <View style={[u.iconDisc, { width: size + 22, height: size + 22, borderRadius: (size + 22) / 2, backgroundColor: mix(accent, colors.surface, theme === 'dark' ? 0.32 : 0.36) }]}>
      <Image source={ICON_ART[slug]} style={{ width: size, height: size, tintColor: ink }} resizeMode="contain" accessibilityIgnoresInvertColors />
    </View>
  );
}

export function SolutionIconRow({ showAll = false }: { showAll?: boolean } = {}) {
  const { colors } = useAppTheme();
  const items = [...PERSONAS, ...WELLNESS_PROGRAMMES];
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={u.bleed}
      contentContainerStyle={u.iconRow} accessibilityLabel="Solutions" testID="solution-icons">
      {items.map((j) => (
        <Pressable key={j.slug} accessibilityRole="link" accessibilityLabel={j.title}
          onPress={() => router.push(journeyHref(j.slug, undefined, showAll ? 'home' : 'solutions'))}
          style={({ pressed }) => [u.iconItem, pressed && u.pressed]} testID={`icon-${j.slug}`}>
          <SolutionIcon slug={j.slug} />
          <Txt variant="caption" style={u.iconLabel} numberOfLines={2} maxFontSizeMultiplier={1.4}>{SHORT[j.slug] ?? j.title}</Txt>
        </Pressable>
      ))}
      {showAll ? (
        <Pressable accessibilityRole="link" accessibilityLabel="All solutions"
          onPress={() => router.navigate('/solutions')}
          style={({ pressed }) => [u.iconItem, pressed && u.pressed]} testID="icon-all">
          <View style={[u.iconDisc, { width: 52, height: 52, borderRadius: 26, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }]}>
            <Chevron dir="right" color={colors.text} size={18} />
          </View>
          <Txt variant="caption" style={u.iconLabel} maxFontSizeMultiplier={1.4}>All</Txt>
        </Pressable>
      ) : null}
    </ScrollView>
  );
}

// ------------------------------------------------------------------ carousel

function useScreenReader() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isScreenReaderEnabled().then(setOn).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('screenReaderChanged', setOn);
    return () => sub.remove();
  }, []);
  return on;
}

function useForeground() {
  const [active, setActive] = useState(AppState.currentState === 'active');
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => setActive(st === 'active'));
    return () => sub.remove();
  }, []);
  return active;
}

const PEEK = 30;
const GAP = 10;

export function SolutionsCarousel({ visible = true, scenes = FEATURED, from = 'solutions' }: { visible?: boolean; scenes?: readonly NativeScene[]; from?: string }) {
  const FEATURED_SCENES = scenes;
  const { colors, motionOff } = useAppTheme();
  const { width } = useWindowDimensions();
  const item = width - 32 - PEEK;
  const step = item + GAP;
  const focused = useIsFocused();
  const foreground = useForeground();
  const screenReader = useScreenReader();
  const [index, setIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [touching, setTouching] = useState(false);
  const ref = useRef<ScrollViewRef>(null);
  const n = FEATURED_SCENES.length;

  const canAuto = !motionOff && !screenReader;
  const running = canAuto && !userPaused && focused && foreground && !touching && visible;

  const goTo = (i: number, animated = !motionOff) => {
    const next = (i + n) % n;
    setIndex(next);
    ref.current?.scrollTo({ x: next * step, animated });
  };

  useEffect(() => {
    if (!running) return;
    const t = setTimeout(() => goTo(index + 1), AUTOPLAY_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- index/running drive the timer
  }, [index, running, step]);

  useEffect(() => {
    ref.current?.scrollTo({ x: index * step, animated: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const settle = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.max(0, Math.min(n - 1, Math.round(e.nativeEvent.contentOffset.x / step)));
    setTouching(false);
    if (i !== index) setIndex(i);
  };

  const scene = FEATURED_SCENES[index];
  return (
    <View style={{ gap: 8 }} accessibilityLabel="Featured solutions">
      <ScrollView
        ref={ref}
        horizontal
        snapToInterval={step}
        snapToAlignment="start"
        decelerationRate="fast"
        disableIntervalMomentum
        showsHorizontalScrollIndicator={false}
        style={u.bleed}
        contentContainerStyle={{ paddingHorizontal: 16, gap: GAP }}
        onScrollBeginDrag={() => setTouching(true)}
        onMomentumScrollEnd={settle}
        onScrollEndDrag={(e) => { if (Math.abs(e.nativeEvent.velocity?.x ?? 0) < 0.05) settle(e); }}
        testID="featured-carousel"
      >
        {FEATURED_SCENES.map((sc, i) => (
          <Slide key={sc.slug} scene={sc} width={item} shown={i === index} onTouch={setTouching} from={from} />
        ))}
      </ScrollView>
      <View style={u.controls}>
        <View style={{ flex: 1, gap: 6 }}>
          <Txt variant="heading" numberOfLines={2} style={{ fontSize: 18, lineHeight: 23 }}>{scene.solution}</Txt>
          <View style={u.dots} accessible accessibilityRole="text" accessibilityLabel={`Solution ${index + 1} of ${n}`} accessibilityLiveRegion="polite">
            {FEATURED_SCENES.map((sc, i) => (
              <View key={sc.slug} style={[u.dot, { backgroundColor: i === index ? colors.text : colors.border }, i === index && u.dotOn]} />
            ))}
          </View>
        </View>
        <RoundButton label="Previous solution" onPress={() => goTo(index - 1)}><Chevron dir="left" color={colors.text} size={18} /></RoundButton>
        <RoundButton label="Next solution" onPress={() => goTo(index + 1)}><Chevron dir="right" color={colors.text} size={18} /></RoundButton>
        {canAuto ? (
          <RoundButton label={userPaused ? 'Play carousel' : 'Pause carousel'} onPress={() => setUserPaused((p) => !p)} testID="banner-pause">
            <Svg width={16} height={16} viewBox="0 0 18 18">
              {userPaused
                ? <Path d="M5 3.5v11l9-5.5z" fill={colors.text} />
                : <Path d="M5.5 3.5v11M12.5 3.5v11" stroke={colors.text} strokeWidth={2.2} strokeLinecap="round" />}
            </Svg>
          </RoundButton>
        ) : null}
      </View>
    </View>
  );
}

function Slide({ scene, width, shown, onTouch, from }: { scene: NativeScene; width: number; shown: boolean; onTouch: (v: boolean) => void; from: string }) {
  const { colors } = useAppTheme();
  const [failed, setFailed] = useState(false);
  const accent = FAMILY_ACCENT[scene.accent];
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${scene.caption} ${scene.solution}`}
      accessibilityHint="Opens the solution"
      importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}
      accessibilityElementsHidden={!shown}
      onPressIn={() => onTouch(true)}
      onPressOut={() => onTouch(false)}
      onPress={() => router.push(journeyHref(scene.journey, scene.option, from))}
      style={({ pressed }) => [u.slide, { width, height: Math.round(width / 1.5), backgroundColor: mix(accent, colors.surface, 0.25) }, pressed && { opacity: 0.9 }]}
      testID={`scene-${scene.slug}`}
    >
      {failed ? null : (
        <Image source={scene.image} style={u.fill} resizeMode="cover" onError={() => setFailed(true)} accessibilityIgnoresInvertColors />
      )}
      <View style={u.captionChip}>
        <Txt variant="bodyStrong" style={u.captionText} numberOfLines={2} maxFontSizeMultiplier={1.4}>{scene.caption}</Txt>
      </View>
    </Pressable>
  );
}

function RoundButton({ label, onPress, children, testID }: { label: string; onPress: () => void; children: React.ReactNode; testID?: string }) {
  const { colors } = useAppTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={2} testID={testID}
      style={({ pressed }) => [u.round, { borderColor: colors.border, backgroundColor: colors.surface }, pressed && { opacity: 0.75 }]}>
      {children}
    </Pressable>
  );
}

// ------------------------------------------------------------------ lists

export function JourneyRows({ group, skip = 0 }: { group: 'personas' | 'wellness'; skip?: number }) {
  const { colors } = useAppTheme();
  const items = (group === 'personas' ? PERSONAS : WELLNESS_PROGRAMMES).slice(skip);
  return (
    <View style={{ gap: 8 }}>
      {items.map((j) => {
        const art = JOURNEY_ART[j.slug];
        const soon = j.slug === 'scalp-health';
        return (
          <Pressable key={j.slug} accessibilityRole="link" accessibilityLabel={`${j.title}${soon ? ', coming soon' : ''}. ${j.description}`}
            onPress={() => router.push(journeyHref(j.slug, undefined, 'solutions'))}
            style={({ pressed }) => [u.row, { backgroundColor: colors.surface, borderColor: colors.border }, pressed && u.pressed]}
            testID={`row-${j.slug}`}>
            <View style={[u.thumb, { backgroundColor: colors.surfaceRaised }]}>
              {art ? <Image source={art.image} style={u.fill} resizeMode="cover" accessibilityIgnoresInvertColors /> : null}
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Txt variant="bodyStrong">{j.title}</Txt>
              <Txt variant="caption" tone="muted" style={u.detail}>{soon ? 'Coming soon preview · ' : ''}{j.description}</Txt>
            </View>
            <Chevron dir="right" color={colors.textSecondary} size={16} />
          </Pressable>
        );
      })}
    </View>
  );
}

const u = StyleSheet.create({
  fill: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  pressed: { opacity: 0.82 },
  bleed: { marginHorizontal: -16 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1 },
  title: { fontSize: 15, lineHeight: 20 },
  detail: { fontSize: 13, lineHeight: 18 },
  cta: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 36 },
  ctaText: { fontSize: 13, lineHeight: 18 },
  more: { alignSelf: 'flex-end', minHeight: 40, justifyContent: 'center', paddingHorizontal: 4 },
  iconRow: { paddingHorizontal: 12, gap: 2 },
  iconItem: { width: 72, minHeight: 92, alignItems: 'center', gap: 6, paddingTop: 2 },
  iconDisc: { alignItems: 'center', justifyContent: 'center' },
  iconLabel: { fontSize: 12, lineHeight: 15, textAlign: 'center' },
  slide: { borderRadius: 20, overflow: 'hidden' },
  captionChip: {
    position: 'absolute', left: 12, bottom: 12, maxWidth: '86%', paddingHorizontal: 12, paddingVertical: 7,
    borderRadius: 10, backgroundColor: 'rgba(16, 46, 40, 0.86)',
  },
  captionText: { color: '#FFFFFF', fontSize: 15, lineHeight: 20 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dots: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  dotOn: { width: 18 },
  round: { width: 48, height: 48, borderRadius: 24, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 72, padding: 8, paddingRight: 12, borderRadius: 16, borderWidth: 1 },
  thumb: { width: 64, height: 56, borderRadius: 12, overflow: 'hidden' },
});
