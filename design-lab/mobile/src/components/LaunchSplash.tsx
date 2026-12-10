import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { brandMotion, brandWordmark, launchPalette } from '@rb-lab/shared';
import { BrandIcon } from './BrandIcon';
import { LaunchTagline } from './LaunchTagline';
import { F } from '../theme/ThemeProvider';

const ringEase = Easing.bezier(0.65, 0, 0.35, 1);
// One full, readable turn of the mark on every cold start (owner, 2026-12-10).
const turnMs = 1600;
const openingKey = 'rb-native-opening-date';

export function LaunchSplash({ ready, still, onFinish, download }: {
  ready: boolean;
  still: boolean;
  onFinish: () => void;
  download?: { receivedBytes: number; totalBytes: number };
}) {
  const dark = useRef(useColorScheme() === 'dark').current;
  const palette = launchPalette[dark ? 'dark' : 'light'];
  const [waiting, setWaiting] = useState(false);
  const isReady = useRef(ready);
  isReady.current = ready;
  const turn = useRef(new Animated.Value(0)).current;
  const word = useRef(new Animated.Value(0)).current;
  const tag = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(1)).current;
  const fraction = download && Number.isFinite(download.totalBytes) && download.totalBytes > 0 &&
    Number.isFinite(download.receivedBytes) && download.receivedBytes >= 0 && download.receivedBytes <= download.totalBytes
    ? download.receivedBytes / download.totalBytes : undefined;
  const amount = download && fraction !== undefined
    ? `${(download.receivedBytes / 1_000_000).toFixed(1)} of ${(download.totalBytes / 1_000_000).toFixed(1)} MB` : undefined;

  useEffect(() => {
    let active = true;
    let animation: Animated.CompositeAnimation | undefined;
    const play = (next: Animated.CompositeAnimation, done: () => void) => {
      animation = next;
      next.start(({ finished }) => { if (active && finished) done(); });
    };
    const timed = (value: Animated.Value, toValue: number, duration: number, easing = Easing.out(Easing.ease)) =>
      Animated.timing(value, { toValue, duration, easing, useNativeDriver: true });
    const finishOrWait = () => {
      if (isReady.current) {
        play(timed(opacity, 0, still ? 200 : 250), onFinish);
      } else {
        setWaiting(true);
        if (still) {
          play(Animated.delay(120), finishOrWait);
        } else {
          turn.setValue(0);
          play(Animated.sequence([timed(turn, 1, turnMs, ringEase), Animated.delay(200)]), finishOrWait);
        }
      }
    };
    const begin = async () => {
      await SplashScreen.hideAsync().catch(() => {});
      if (!active) return;
      if (brandMotion.nativeOpening === 'daily') {
        const today = new Date().toLocaleDateString('en-CA');
        const last = await AsyncStorage.getItem(openingKey).catch(() => null);
        if (!active) return;
        if (last === today) {
          word.setValue(1);
          tag.setValue(1);
          finishOrWait();
          return;
        }
        void AsyncStorage.setItem(openingKey, today).catch(() => {});
      }
      if (still) {
        turn.setValue(0);
        word.setValue(1);
        tag.setValue(1);
        play(Animated.delay(1200), finishOrWait);
        return;
      }
      play(Animated.sequence([
        Animated.parallel([
          timed(turn, 1, turnMs, ringEase),
          Animated.sequence([Animated.delay(500), timed(word, 1, 400, Easing.bezier(0.2, 0, 0, 1))]),
          Animated.sequence([Animated.delay(900), Animated.timing(tag, { toValue: 1, duration: 2100, easing: Easing.linear, useNativeDriver: false })]),
        ]),
        Animated.delay(500),
      ]), finishOrWait);
    };
    const frame = requestAnimationFrame(() => { void begin(); });
    return () => {
      active = false;
      cancelAnimationFrame(frame);
      animation?.stop();
    };
  }, [onFinish, opacity, still, tag, turn, word]);

  return (
    <Animated.View testID="brand-launch" accessibilityViewIsModal
      style={[StyleSheet.absoluteFill, styles.splash, { backgroundColor: palette.background, opacity }]}>
      <BrandIcon name="master" size={144} color={palette.icon} turn={still ? undefined : turn} degrees={360} />
      <View pointerEvents="none" style={styles.below}>
        <Animated.View style={{ opacity: word, transform: [{ translateY: word.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }}>
          <SvgXml width={254} height={21.6} xml={`<svg viewBox="0 1220 1765 150">${brandWordmark.replaceAll('currentColor', palette.word)}</svg>`} />
        </Animated.View>
        <View style={styles.tagline}>
          <LaunchTagline progress={tag} color={palette.word} width={230} />
        </View>
        {waiting && !ready && fraction !== undefined && (
          <View style={{ marginTop: 36, alignItems: 'center', gap: 10 }} accessible accessibilityRole="progressbar"
            accessibilityLabel="Downloading content" accessibilityValue={{ min: 0, max: 100, now: Math.floor(fraction * 100), text: amount }}>
            <View style={[styles.progress, { backgroundColor: `${palette.icon}38` }]}>
              <View style={{ height: 4, width: `${fraction * 100}%`, backgroundColor: palette.icon }} />
            </View>
            <Text style={{ color: palette.word, fontFamily: F.medium, fontSize: 13, fontVariant: ['tabular-nums'] }}>
              Downloading content · {amount}
            </Text>
          </View>
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  splash: { alignItems: 'center', justifyContent: 'center', zIndex: 100 },
  below: { position: 'absolute', top: '50%', marginTop: 104, alignItems: 'center' },
  tagline: { marginTop: 16 },
  progress: { width: 180, height: 4, borderRadius: 2, overflow: 'hidden' },
});
