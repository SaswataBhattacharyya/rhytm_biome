/**
 * App structure plan (relay/APP_STRUCTURE_PLAN.md) · Home building blocks.
 *
 * - `MoodRow`: “How are you feeling today?” with five moods. A signed-in
 *   customer with logging allowed saves the mood in one tap through the same
 *   DailyProvider.save / buildLogInput path as the Log tab, then sees
 *   “Saved · Add more”, which opens Log. Guests, accounts without logging
 *   consent and days with an unresolved conflict open Log instead, so the
 *   Log tab keeps its consent and conflict handling.
 * - `KitFinderCard`: “Not sure which kit you need?” → /kit-finder.
 * - `HowItWorksStrip`: Order · Collect · Lab · Report → the full guide.
 * - `HelpRow`: Chat with us and FAQs (replaces the floating Chat button).
 */
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { MOODS, buildLogInput, localDateIn, moodOf, type PilotMood } from '@rb-lab/shared';
import { describeError, useDaily } from '../data/DailyProvider';
import { useChrome } from '../navigation/chrome';
import { useAppTheme } from '../theme/ThemeProvider';
import { Chevron } from './FeaturedBanner';
import { Doodle } from './kitDoodles';
import { Txt, mix } from './ui';
import type { ViewRef } from '../types/refs';

// ------------------------------------------------------------------ mood

/** Simple drawn faces, low → great (mouth curve only; no emoji font dependency). */
const MOUTH: Record<string, string> = {
  low: 'M8 16.5 Q12 13 16 16.5',
  meh: 'M8.5 15.5 Q12 14.5 15.5 15.8',
  okay: 'M8.5 15 H15.5',
  good: 'M8 14 Q12 17 16 14',
  great: 'M7.5 13.5 Q12 19 16.5 13.5',
};

function Face({ mood, color, fill }: { mood: string; color: string; fill: string }) {
  return (
    <Svg width={30} height={30} viewBox="0 0 24 24" accessible={false}>
      <Circle cx={12} cy={12} r={10.5} fill={fill} stroke={color} strokeWidth={1.5} />
      <Circle cx={8.8} cy={9.8} r={1.1} fill={color} />
      <Circle cx={15.2} cy={9.8} r={1.1} fill={color} />
      <Path d={MOUTH[mood] ?? MOUTH.okay} stroke={color} strokeWidth={1.6} fill="none" strokeLinecap="round" />
    </Svg>
  );
}

export function MoodRow() {
  const daily = useDaily();
  const { session, meta, reader, queue, dayTick } = daily;
  const { colors } = useAppTheme();
  const signedIn = session.status === 'signedIn';
  const tz = meta.timezone;
  const today = tz ? localDateIn(tz).date : null;
  const [busy, setBusy] = useState<PilotMood | null>(null);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(useCallback(() => {
    if (reader && today) void reader.refresh(today);
  }, [reader, today]));

  void dayTick;
  const pending = today ? queue.find((q) => q.localDate === today) : undefined;
  const serverLog = today && reader ? reader.confirmed(today) : undefined;
  const current: PilotMood | null = pending ? moodOf(pending.input) : moodOf(serverLog ?? null);
  const canQuickSave = signedIn && !!tz && !!today && meta.consent !== 'missing' && pending?.state !== 'conflict';

  const pick = async (mood: PilotMood) => {
    if (!signedIn) {
      router.push({ pathname: '/sign-in', params: { next: '/log' } });
      return;
    }
    if (!canQuickSave || !today || !tz) {
      router.navigate('/log');
      return;
    }
    if (mood === current) {
      router.navigate('/log');
      return;
    }
    setBusy(mood);
    setError(null);
    try {
      const base = pending?.input.base_revision ?? serverLog?.revision ?? 0;
      await daily.save(today, buildLogInput({ baseRevision: base, timezone: serverLog?.timezone ?? tz, mood }));
    } catch (e) {
      setError(describeError(e).text);
    } finally {
      setBusy(null);
    }
  };

  const status = error
    ? error
    : !signedIn
      ? 'Sign in to keep a daily check-in.'
      : pending?.state === 'conflict'
        ? 'Choose which check-in to keep in Log.'
        : current
          ? pending ? 'Saved on this phone · waiting to sync' : 'Saved for today'
          : null;

  return (
    <View style={[h.card, { backgroundColor: colors.surface, borderColor: colors.border }]} testID="mood-row">
      <Txt variant="bodyStrong" accessibilityRole="header" style={h.title}>How are you feeling today?</Txt>
      <View style={h.moods} accessibilityRole="radiogroup" accessibilityLabel="Today’s mood">
        {MOODS.map((m) => {
          const on = current === m.id;
          return (
            <Pressable key={m.id} accessibilityRole="radio" accessibilityLabel={m.label}
              accessibilityState={{ checked: on, busy: busy === m.id }}
              accessibilityHint={signedIn ? (canQuickSave ? 'Saves today’s mood' : 'Opens Log') : 'Sign in to save your mood'}
              disabled={busy !== null}
              onPress={() => void pick(m.id as PilotMood)}
              style={({ pressed }) => [h.mood, pressed && h.pressed, busy === m.id && { opacity: 0.5 }]}
              testID={`mood-${m.id}`}>
              <Face mood={m.id} color={on ? colors.onAction : colors.textSecondary} fill={on ? colors.action : 'transparent'} />
              <Txt variant="caption" tone={on ? 'text' : 'muted'} style={h.moodLabel} maxFontSizeMultiplier={1.3}>{m.label}</Txt>
            </Pressable>
          );
        })}
      </View>
      <View style={h.footer}>
        {status ? (
          <Txt variant="caption" tone={error ? 'danger' : 'secondary'} style={{ flex: 1 }} accessibilityLiveRegion="polite">{status}</Txt>
        ) : <View style={{ flex: 1 }} />}
        <Pressable accessibilityRole="link" accessibilityLabel="Add sleep, digestion and more in Log" hitSlop={6}
          onPress={() => router.navigate('/log')} style={({ pressed }) => [h.more, pressed && h.pressed]} testID="mood-add-more">
          <Txt variant="label" style={{ fontSize: 13 }}>{current ? 'Add more' : 'Open Log'}</Txt>
          <Chevron dir="right" color={colors.text} size={14} />
        </Pressable>
      </View>
    </View>
  );
}

// ------------------------------------------------------------------ kit finder entry

export function KitFinderCard({ compact = false }: { compact?: boolean }) {
  return compact ? <KitFinderBanner /> : <KitFinderJelly />;
}

function KitFinderBanner() {
  const { colors } = useAppTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Not sure where to start? Take the kit finder"
      accessibilityHint="Opens a short questionnaire" onPress={() => router.push('/kit-finder')}
      style={({ pressed }) => [h.finder, h.finderCompact, { backgroundColor: colors.scene, borderColor: colors.border }, pressed && h.pressed]}
      testID="kit-finder-banner">
      <View style={{ flex: 1, gap: 2 }}>
        <Txt variant="bodyStrong" style={h.title}>Not sure where to start?</Txt>
        <Txt variant="caption" tone="secondary" style={h.detail}>Take the kit finder</Txt>
      </View>
      <View style={[h.finderBtn, { backgroundColor: colors.action }]}>
        <Txt variant="label" tone="onAction" style={{ fontSize: 14 }}>Start</Txt>
      </View>
    </Pressable>
  );
}

/**
 * Home "Not sure where to start?" card, as on the website: when it scrolls
 * into view it falls, lands with a jelly squash and wobble, the doodle pops
 * and the button wiggles; soft bubbles drift behind. Plays once; off when
 * motion is paused or reduced.
 */
function KitFinderJelly() {
  const { colors, motionOff } = useAppTheme();
  const { height: screenH } = useWindowDimensions();
  const ref = useRef<ViewRef>(null);
  const [shown, setShown] = useState(motionOff);
  const fall = useRef(new Animated.Value(motionOff ? 1 : 0)).current;
  const jelly = useRef(new Animated.Value(1)).current;
  const wiggle = useRef(new Animated.Value(0)).current;
  const bubble = useRef(new Animated.Value(0)).current;

  // Wait until the card is on screen (checked a few times a second until then).
  useEffect(() => {
    if (shown) return;
    // Start checking once Home has finished laying out (photos load late and
    // push the card down), and only count it after two visible checks in a row.
    let hits = 0; let id: ReturnType<typeof setInterval> | undefined;
    const start = setTimeout(() => {
      id = setInterval(() => {
        ref.current?.measureInWindow((_x, y, _w, hh) => {
          hits = hh > 0 && y < screenH * 0.8 && y + hh > 0 ? hits + 1 : 0;
          if (hits >= 2) setShown(true);
        });
      }, 150);
    }, 1800);
    return () => { clearTimeout(start); if (id) clearInterval(id); };
  }, [shown, screenH]);

  useEffect(() => {
    if (!shown || motionOff) return;
    Animated.sequence([
      Animated.timing(fall, { toValue: 1, duration: 380, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      Animated.timing(jelly, { toValue: 0, duration: 70, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.spring(jelly, { toValue: 1, friction: 3, tension: 120, useNativeDriver: true }),
      Animated.timing(wiggle, { toValue: 1, duration: 600, easing: Easing.linear, useNativeDriver: true }),
    ]).start();
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(bubble, { toValue: 1, duration: 4000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(bubble, { toValue: 0, duration: 4000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [shown, motionOff, fall, jelly, wiggle, bubble]);

  // Landing squash (jelly 0) springs back through stretch to rest (jelly 1).
  const scaleX = Animated.multiply(fall.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }),
    jelly.interpolate({ inputRange: [0, 1, 2], outputRange: [1.12, 1, 0.88] }));
  const scaleY = Animated.multiply(fall.interpolate({ inputRange: [0, 1], outputRange: [1.08, 1] }),
    jelly.interpolate({ inputRange: [0, 1, 2], outputRange: [0.8, 1, 1.2] }));
  const translateY = fall.interpolate({ inputRange: [0, 1], outputRange: [-160, 0] });
  const opacity = fall.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 1] });
  const artScale = jelly.interpolate({ inputRange: [0, 1, 2], outputRange: [0.6, 1, 1.25] });
  const btnScaleX = wiggle.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [1, 1.08, 0.95, 1.03, 1] });
  const btnScaleY = wiggle.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [1, 0.92, 1.06, 0.98, 1] });
  const drift = bubble.interpolate({ inputRange: [0, 1], outputRange: [0, -22] });

  return (
    <View ref={ref} collapsable={false}>
      <Animated.View style={{ opacity: shown ? opacity : 0, transform: [{ translateY }, { scaleX }, { scaleY }] }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Not sure where to start? Find my kit"
          accessibilityHint="Opens a short questionnaire" onPress={() => router.push('/kit-finder')}
          style={({ pressed }) => [h.jelly, { backgroundColor: colors.surface, borderColor: colors.border }, pressed && h.pressed]}
          testID="kit-finder-card">
          <Animated.View pointerEvents="none" style={[h.bubble, { width: 120, height: 120, right: -34, top: -56, backgroundColor: mix('#f6d98b', colors.surface, 0.35), transform: [{ translateX: drift }] }]} />
          <Animated.View pointerEvents="none" style={[h.bubble, { width: 90, height: 90, left: -20, bottom: -40, backgroundColor: mix('#cfe8d3', colors.surface, 0.45), transform: [{ translateY: drift }] }]} />
          <Animated.View style={{ transform: [{ scale: artScale }] }}>
            <Doodle question={null} option={null} size={76} />
          </Animated.View>
          <View style={{ flex: 1, gap: 4 }}>
            <Txt variant="bodyStrong" style={[h.title, { fontSize: 18 }]}>Not sure where to start?</Txt>
            <Txt variant="caption" tone="secondary" style={h.detail}>Answer a few quick questions and we’ll suggest the right kit.</Txt>
            <Animated.View style={[h.finderBtn, { backgroundColor: colors.action, alignSelf: 'flex-start', marginTop: 6, transform: [{ scaleX: btnScaleX }, { scaleY: btnScaleY }] }]}>
              <Txt variant="label" tone="onAction" style={{ fontSize: 14 }}>Find my kit</Txt>
            </Animated.View>
          </View>
        </Pressable>
      </Animated.View>
    </View>
  );
}

// ------------------------------------------------------------------ how it works

const STEPS = [
  { n: '1', title: 'Order', detail: 'Pick a kit' },
  { n: '2', title: 'Collect', detail: 'At home' },
  { n: '3', title: 'Lab', detail: 'We analyse it' },
  { n: '4', title: 'Report', detail: 'In your account' },
];

export function HowItWorksStrip() {
  const { colors } = useAppTheme();
  return (
    <View style={{ gap: 10 }}>
      <View style={h.sectionHead}>
        <Txt variant="title" accessibilityRole="header" style={h.sectionTitle}>How it works</Txt>
        <Pressable accessibilityRole="link" accessibilityLabel="See the full guide" hitSlop={6}
          onPress={() => router.push({ pathname: '/help/[topic]', params: { topic: 'how-it-works' } })}
          style={({ pressed }) => [h.more, pressed && h.pressed]} testID="how-it-works-more">
          <Txt variant="label" style={{ fontSize: 13 }}>Full guide</Txt>
          <Chevron dir="right" color={colors.text} size={14} />
        </Pressable>
      </View>
      <View style={h.steps}>
        {STEPS.map((st) => (
          <View key={st.n} style={[h.step, { backgroundColor: colors.surface, borderColor: colors.border }]}
            accessible accessibilityLabel={`Step ${st.n}. ${st.title}. ${st.detail}`}>
            <View style={[h.stepNum, { backgroundColor: mix(colors.action, colors.surface, 0.14) }]}>
              <Txt variant="label" style={{ fontSize: 12, lineHeight: 16 }}>{st.n}</Txt>
            </View>
            <Txt variant="bodyStrong" style={{ fontSize: 14, lineHeight: 18 }} numberOfLines={1} adjustsFontSizeToFit>{st.title}</Txt>
            <Txt variant="caption" tone="muted" style={{ fontSize: 11.5, lineHeight: 15 }}>{st.detail}</Txt>
          </View>
        ))}
      </View>
    </View>
  );
}

// ------------------------------------------------------------------ help

export function HelpRow() {
  const { colors } = useAppTheme();
  const { openSupport } = useChrome();
  const ref = useRef<ViewRef>(null);
  return (
    <View style={{ gap: 10 }}>
      <Txt variant="title" accessibilityRole="header" style={h.sectionTitle}>Need help?</Txt>
      <View style={h.helpRow}>
        <Pressable ref={ref} accessibilityRole="button" accessibilityLabel="Chat with us" onPress={() => openSupport(ref)}
          style={({ pressed }) => [h.help, { backgroundColor: colors.surface, borderColor: colors.border }, pressed && h.pressed]}
          testID="home-chat">
          <Txt variant="bodyStrong" style={h.title}>Chat with us</Txt>
          <Txt variant="caption" tone="muted" style={h.detail}>Kits, samples and orders</Txt>
        </Pressable>
        <Pressable accessibilityRole="link" accessibilityLabel="FAQs"
          onPress={() => router.push({ pathname: '/help/[topic]', params: { topic: 'support' } })}
          style={({ pressed }) => [h.help, { backgroundColor: colors.surface, borderColor: colors.border }, pressed && h.pressed]}
          testID="home-faqs">
          <Txt variant="bodyStrong" style={h.title}>FAQs</Txt>
          <Txt variant="caption" tone="muted" style={h.detail}>Quick answers</Txt>
        </Pressable>
      </View>
    </View>
  );
}

export const h = StyleSheet.create({
  pressed: { opacity: 0.8 },
  card: { borderWidth: 1, borderRadius: 16, paddingVertical: 12, paddingHorizontal: 14, gap: 8 },
  title: { fontSize: 15, lineHeight: 20 },
  detail: { fontSize: 13, lineHeight: 18 },
  moods: { flexDirection: 'row', justifyContent: 'space-between' },
  mood: { flex: 1, minHeight: 56, alignItems: 'center', gap: 3, paddingTop: 2 },
  moodLabel: { fontSize: 12, lineHeight: 15 },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 28 },
  more: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 40, paddingHorizontal: 2 },
  finder: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, borderWidth: 1, paddingVertical: 14, paddingHorizontal: 14 },
  finderCompact: { paddingVertical: 10 },
  jelly: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 24, borderWidth: 1.5, padding: 16, overflow: 'hidden',
    shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 3 },
  bubble: { position: 'absolute', borderRadius: 999 },
  finderBtn: { minHeight: 44, borderRadius: 10, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center' },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontSize: 20, lineHeight: 26 },
  steps: { flexDirection: 'row', gap: 8 },
  step: { flex: 1, borderWidth: 1, borderRadius: 12, padding: 8, gap: 3 },
  stepNum: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  helpRow: { flexDirection: 'row', gap: 10 },
  help: { flex: 1, borderWidth: 1, borderRadius: 14, padding: 12, gap: 2, minHeight: 64 },
});
