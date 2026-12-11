/**
 * Relay 29 · Home solutions banner. The five Variant B website scenes in the
 * same order: one at a time, image and caption as one native link to the
 * solution screen.
 *
 * - Swipe (paging) or use the previous/next buttons; the position indicator
 *   reads "Solution 2 of 7".
 * - Auto-advances gently every 6 s while Home is focused and the app is in
 *   the foreground. Any swipe, button or tap restarts the countdown; it stops
 *   while a finger is down, with Pause motion, OS reduced motion, a screen
 *   reader, or the banner's own Pause control.
 * - Off-screen scenes are hidden from assistive technology so the image,
 *   caption and destination announced are always the visible one.
 */
import { router, useIsFocused } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  AccessibilityInfo,
  AppState,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { FAMILY_ACCENT } from '@rb-lab/shared';
import { FEATURED, type NativeScene } from '../data/featured';
import { useAppTheme } from '../theme/ThemeProvider';
import { mix, Txt } from './ui';
import type { ScrollViewRef } from '../types/refs';

export const AUTOPLAY_MS = 6000;
const GUTTER = 16;

/** `from` names the screen the back control returns to ('home' or the Explore section). */
export function journeyHref(journey: string, option?: string, from?: string) {
  return { pathname: '/journeys/[slug]' as const, params: { slug: journey, ...(option ? { option } : {}), ...(from ? { from } : {}) } };
}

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

export function Chevron({ dir, color, size = 20 }: { dir: 'left' | 'right'; color: string; size?: number }) {
  // Shaftless arrowhead, as on the website controls.
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20">
      <Path d={dir === 'right' ? 'M7.5 4.5 13 10l-5.5 5.5' : 'M12.5 4.5 7 10l5.5 5.5'} stroke={color} strokeWidth={2}
        fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function FeaturedBanner() {
  const { colors, motionOff } = useAppTheme();
  const { width } = useWindowDimensions();
  const page = width - GUTTER * 2;
  const focused = useIsFocused();
  const foreground = useForeground();
  const screenReader = useScreenReader();
  const [index, setIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [touching, setTouching] = useState(false);
  const ref = useRef<ScrollViewRef>(null);
  const n = FEATURED.length;

  const canAuto = !motionOff && !screenReader;
  const running = canAuto && !userPaused && focused && foreground && !touching;

  const goTo = (i: number) => {
    const next = (i + n) % n;
    setIndex(next);
    ref.current?.scrollTo({ x: next * page, animated: !motionOff });
  };

  // One timer per shown scene: any change of index (swipe, button, autoplay)
  // restarts the six-second countdown.
  useEffect(() => {
    if (!running) return;
    const t = setTimeout(() => goTo(index + 1), AUTOPLAY_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- goTo is recreated each render; index/running drive it
  }, [index, running, page]);

  // Keep the shown scene aligned after a rotation or font change.
  useEffect(() => {
    ref.current?.scrollTo({ x: index * page, animated: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const onSettle = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.round(e.nativeEvent.contentOffset.x / page);
    setTouching(false);
    if (i !== index && i >= 0 && i < n) setIndex(i);
  };

  return (
    <View style={st.wrap} accessibilityLabel="Featured solutions">
      <ScrollView
        ref={ref}
        horizontal
        pagingEnabled
        decelerationRate="fast"
        showsHorizontalScrollIndicator={false}
        style={{ width: page }}
        onScrollBeginDrag={() => setTouching(true)}
        onMomentumScrollEnd={onSettle}
        onScrollEndDrag={(e) => {
          // A drag that doesn't fling may end without momentum.
          if (Math.abs(e.nativeEvent.velocity?.x ?? 0) < 0.05) onSettle(e);
        }}
        testID="featured-banner"
      >
        {FEATURED.map((scene, i) => (
          <Scene key={scene.slug} scene={scene} width={page} shown={i === index} onTouch={setTouching} />
        ))}
      </ScrollView>

      <View style={st.controls}>
        <RoundButton label="Previous solution" onPress={() => goTo(index - 1)}>
          <Chevron dir="left" color={colors.text} />
        </RoundButton>
        <View style={st.dots} accessible accessibilityRole="text" accessibilityLabel={`Solution ${index + 1} of ${n}`}
          accessibilityLiveRegion="polite">
          {FEATURED.map((sc, i) => (
            <View key={sc.slug} style={[st.dot, { backgroundColor: i === index ? colors.text : colors.border }, i === index && st.dotOn]} />
          ))}
        </View>
        <RoundButton label="Next solution" onPress={() => goTo(index + 1)}>
          <Chevron dir="right" color={colors.text} />
        </RoundButton>
        {canAuto ? (
          <RoundButton label={userPaused ? 'Play banner' : 'Pause banner'} onPress={() => setUserPaused((p) => !p)} testID="banner-pause">
            <Svg width={18} height={18} viewBox="0 0 18 18">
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

function Scene({ scene, width, shown, onTouch }: { scene: NativeScene; width: number; shown: boolean; onTouch: (v: boolean) => void }) {
  const { colors } = useAppTheme();
  const [failed, setFailed] = useState(false);
  const accent = FAMILY_ACCENT[scene.accent];
  const frameH = Math.round((width - 14) / 1.5);
  return (
    <View
      style={{ width }}
      importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}
      accessibilityElementsHidden={!shown}
    >
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`${scene.caption} ${scene.solution}`}
        accessibilityHint="Opens the solution"
        onPressIn={() => onTouch(true)}
        onPressOut={() => onTouch(false)}
        onPress={() => router.push(journeyHref(scene.journey, scene.option, 'home'))}
        style={({ pressed }) => [st.link, pressed && { opacity: 0.88 }]}
        testID={`scene-${scene.slug}`}
      >
        <View style={[st.frame, { height: frameH, marginRight: 14 }]}>
          <View style={[st.plate, { backgroundColor: mix(accent, colors.surface, 0.3) }]} />
          <View style={[st.mat, { backgroundColor: mix(accent, colors.surface, 0.22) }]}>
            {failed ? null : (
              <Image source={scene.image} style={st.fill} resizeMode="cover" onError={() => setFailed(true)}
                accessibilityIgnoresInvertColors />
            )}
          </View>
        </View>
        <Txt variant="display" style={st.caption} maxFontSizeMultiplier={1.6}>{scene.caption}</Txt>
        <Txt tone="secondary" style={st.line}>{scene.line}</Txt>
        <View style={[st.cta, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Txt variant="bodyStrong">View solution</Txt>
          <Chevron dir="right" color={colors.text} size={16} />
        </View>
      </Pressable>
    </View>
  );
}

function RoundButton({ label, onPress, children, testID }: { label: string; onPress: () => void; children: ReactNode; testID?: string }) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={4}
      testID={testID}
      style={({ pressed }) => [st.round, { borderColor: colors.border, backgroundColor: colors.surface }, pressed && { opacity: 0.75 }]}
    >
      {children}
    </Pressable>
  );
}

const st = StyleSheet.create({
  fill: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  wrap: { gap: 14 },
  link: { gap: 10, paddingBottom: 4 },
  frame: { position: 'relative', marginBottom: 14 },
  plate: {
    ...StyleSheet.absoluteFill,
    borderTopLeftRadius: 30, borderTopRightRadius: 10, borderBottomRightRadius: 30, borderBottomLeftRadius: 10,
    transform: [{ translateX: 10 }, { translateY: 10 }, { rotate: '2deg' }],
  },
  mat: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
    borderTopLeftRadius: 30, borderTopRightRadius: 10, borderBottomRightRadius: 30, borderBottomLeftRadius: 10,
  },
  caption: { fontSize: 28, lineHeight: 32, letterSpacing: -0.6, marginTop: 4 },
  line: { fontSize: 16, lineHeight: 23 },
  cta: {
    alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6,
    minHeight: 48, paddingLeft: 18, paddingRight: 12, borderRadius: 999, borderWidth: 1, marginTop: 2,
  },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dots: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 4, minHeight: 48 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  dotOn: { width: 20 },
  round: { width: 48, height: 48, borderRadius: 24, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
