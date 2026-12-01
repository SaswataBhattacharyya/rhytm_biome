import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Modal, StyleSheet, View } from 'react-native';
import { motionTest, testIntroMode, type TestIntroEntry } from '@rb-lab/shared';
import { F, useAppTheme } from '../theme/ThemeProvider';
import { useTestIntro } from '../data/TestIntroProvider';
import { BrandIcon } from './BrandIcon';

const ease = Easing.bezier(0.65, 0, 0.35, 1);
type Artwork = NonNullable<ReturnType<typeof motionTest>>;
type RenderPage = (tile: ReactNode) => ReactNode;

function TestAnimation({ artwork, entry, renderPage }: { artwork: Artwork; entry: TestIntroEntry; renderPage?: RenderPage }) {
  const { motionOff, theme } = useAppTheme();
  const remote = useTestIntro();
  const dark = theme === 'dark';
  const [finished, setFinished] = useState(false);
  const [modalShown, setModalShown] = useState(false);
  const [revealingPage, setRevealingPage] = useState(false);
  // Snapshot on entry: a config refresh can affect the next visit.
  const chosen = useRef(testIntroMode(entry, remote, motionOff));
  const mode = motionOff || finished ? 'off' : chosen.current;
  const turn = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.9)).current;
  const label = useRef(new Animated.Value(0)).current;
  const overlay = mode === 'interstitial' && !finished;
  useEffect(() => {
    if (mode === 'off') { turn.setValue(0); return; }
    if (mode === 'interstitial' && !modalShown) return;
    const timed = (value: Animated.Value, toValue: number, duration: number, delay = 0) =>
      Animated.timing(value, { toValue, duration, delay, easing: ease, useNativeDriver: true });
    const animation = mode === 'header'
      ? timed(turn, 1, 700, 150)
      : Animated.parallel([
          timed(turn, 1, 700),
          timed(scale, 1, 300),
          timed(label, 1, 300, 220),
          Animated.sequence([timed(opacity, 1, 160), Animated.delay(590), timed(opacity, 0, 200)]),
        ]);
    animation.start(({ finished: settled }) => {
      if (settled) { setFinished(true); turn.setValue(0); }
    });
    const reveal = mode === 'interstitial' ? setTimeout(() => setRevealingPage(true), 750) : undefined;
    return () => { clearTimeout(reveal); animation.stop(); };
  }, [label, modalShown, mode, opacity, scale, turn]);

  const tile = (
    <View style={[styles.tile, { backgroundColor: artwork.background }]}>
      <BrandIcon name={artwork.icon} color={artwork.ink} size={68} turn={mode === 'header' ? turn : undefined} />
    </View>
  );
  const covered = overlay && !revealingPage;
  return (
    <>
      {renderPage ? (
        <View style={[styles.page, covered && styles.covered]} pointerEvents={covered ? 'none' : 'auto'}
          accessibilityElementsHidden={covered} importantForAccessibility={covered ? 'no-hide-descendants' : 'auto'}>
          {renderPage(tile)}
        </View>
      ) : tile}
      {overlay && (
        <Modal transparent animationType="none" statusBarTranslucent navigationBarTranslucent visible
          onShow={() => setModalShown(true)} onRequestClose={() => setFinished(true)}>
          <Animated.View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants"
            style={[styles.overlay, { backgroundColor: dark ? '#1E242B' : artwork.background, opacity }]}>
            <Animated.View style={{ transform: [{ scale }] }}>
              <BrandIcon name={artwork.icon} color={dark ? artwork.background : artwork.ink} size={120} turn={turn} />
            </Animated.View>
            <Animated.Text style={{ color: dark ? '#F8F9F8' : '#1E242B', opacity: label, fontFamily: F.semibold, fontSize: 20,
              transform: [{ translateY: label.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }] }}>
              {artwork.name}
            </Animated.Text>
          </Animated.View>
        </Modal>
      )}
    </>
  );
}

export function TestMotion({ family, entry = 'account', renderPage }: { family: unknown; entry?: TestIntroEntry; renderPage?: RenderPage }) {
  const artwork = motionTest(family);
  return artwork ? <TestAnimation key={artwork.name} artwork={artwork} entry={entry} renderPage={renderPage} /> : renderPage?.(null);
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  covered: { opacity: 0 },
  tile: { width: 88, height: 88, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  overlay: { flex: 1, gap: 26, alignItems: 'center', justifyContent: 'center' },
});
