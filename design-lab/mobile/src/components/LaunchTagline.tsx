/**
 * Launch tagline, built the way a pen-stroke logo animation works: snakes
 * (lines as thick as the letters' stems) come out of RHYTHM in the wordmark,
 * travel along an arc, flow into a letter and slide along its centre line
 * until each one lies exactly on its stroke. All snakes move at once; when
 * they have landed, the exact Hanken Grotesk letters fade in under them so
 * the tagline ends crisp. Runs on the UI thread (Reanimated), so it stays
 * smooth while the app mounts behind the splash.
 */
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing, useAnimatedProps, useSharedValue, withDelay, withTiming, type SharedValue,
} from 'react-native-reanimated';
import Svg, { G, Path } from 'react-native-svg';
import { brandMotion, launchTaglineOutline as outline } from '@rb-lab/shared';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedG = Animated.createAnimatedComponent(G);

export const TAGLINE_DELAY_MS = 950;
export const TAGLINE_MS = 1500;
// Fractions of the run: scattered starts, each snake's travel, the final settle.
const SCATTER = 0.16;
const TRAVEL = 0.7;
const SETTLE_FROM = 0.86;
const travelEase = Easing.bezierFn(0.4, 0, 0.2, 1); // standard "snappy" ease

// Wordmark geometry relative to the tagline box (both centred in LaunchSplash):
// wordmark 254 × 21.6 px, GAP px above the tagline.
export const GAP = 18;
const WORD_W = 254;
const RHYTHM = [0.009, 0.553]; // RHYTHM's share of the wordmark width

type Pt = [number, number];
const cubicLength = (a: Pt, b: Pt, c: Pt, d: Pt) => {
  let len = 0; let prev = a;
  for (let i = 1; i <= 64; i++) {
    const t = i / 64; const u = 1 - t;
    const p: Pt = [0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]) as Pt;
    len += Math.hypot(p[0] - prev[0], p[1] - prev[1]); prev = p;
  }
  return len;
};

function buildSnakes(widthPx: number) {
  const k = outline.width / widthPx; // font units per px
  const strokes = outline.strokes.map((s) => {
    const nums = s.d.replace(/[ML]/g, ' ').trim().split(/\s+/).map(Number);
    const start: Pt = [nums[0], nums[1]];
    // Initial direction of the stroke, a little way in.
    const j = Math.min(nums.length - 2, 6);
    const dx = nums[j] - nums[0]; const dy = nums[j + 1] - nums[1]; const n = Math.hypot(dx, dy) || 1;
    return { ...s, start, dir: [dx / n, dy / n] as Pt, rest: s.d.slice(s.d.indexOf('L')) };
  });
  const left = ((widthPx - WORD_W) / 2 + RHYTHM[0] * WORD_W) * k;
  const right = ((widthPx - WORD_W) / 2 + RHYTHM[1] * WORD_W) * k;
  const oy = -(GAP + 2) * k; // inside the bottom of RHYTHM
  return strokes.map((s, i) => {
    const o: Pt = [left + ((right - left) * (i + 0.5)) / strokes.length, oy];
    // Leave RHYTHM heading down, arrive tangent to the stroke's own direction.
    const reach = 650 + Math.abs(s.start[0] - o[0]) * 0.18;
    const c1: Pt = [o[0], o[1] + reach];
    const c2: Pt = [s.start[0] - s.dir[0] * reach, s.start[1] - s.dir[1] * reach];
    const lead = cubicLength(o, c1, c2, s.start);
    const f = (v: number) => v.toFixed(1);
    return {
      d: `M${f(o[0])} ${f(o[1])}C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(s.start[0])} ${f(s.start[1])}${s.rest}`,
      lead,
      length: s.length,
      delay: (((i * 37) % 13) / 13) * SCATTER,
    };
  });
}

function Snake({ s, progress, color }: { s: ReturnType<typeof buildSnakes>[number]; progress: SharedValue<number>; color: string }) {
  const props = useAnimatedProps(() => {
    const t = Math.min(1, Math.max(0, (progress.value - s.delay) / TRAVEL));
    // A dash as long as the stroke slides from before the arc's start until
    // it lies exactly on the stroke: [−length, 0] → [lead, lead + length].
    return {
      strokeDashoffset: s.length - travelEase(t) * (s.lead + s.length),
      strokeOpacity: t > 0 ? 1 : 0,
    };
  });
  return (
    <AnimatedPath d={s.d} fill="none" stroke={color} strokeWidth={outline.stem * 0.96}
      strokeLinecap="round" strokeLinejoin="round"
      strokeDasharray={[s.length, s.lead + s.length + 10]} animatedProps={props} />
  );
}

export function LaunchTagline({ mode, color, width }: { mode: 'idle' | 'play' | 'done'; color: string; width: number }) {
  const progress = useSharedValue(0);
  // Once the snakes have landed they are removed, leaving only the static
  // letters, so nothing is redrawn for the rest of the splash.
  const [landed, setLanded] = useState(false);
  useEffect(() => {
    if (mode === 'play') {
      progress.value = withDelay(TAGLINE_DELAY_MS, withTiming(1, { duration: TAGLINE_MS, easing: Easing.linear }));
      const timer = setTimeout(() => setLanded(true), TAGLINE_DELAY_MS + TAGLINE_MS + 50);
      return () => clearTimeout(timer);
    }
    if (mode === 'done') { progress.value = 1; setLanded(true); }
    return undefined;
  }, [mode, progress]);
  const settle = (v: number) => {
    'worklet';
    return Math.min(1, Math.max(0, (v - SETTLE_FROM) / (1 - SETTLE_FROM)));
  };
  const lettersProps = useAnimatedProps(() => ({ opacity: settle(progress.value) }));
  const snakesProps = useAnimatedProps(() => ({ opacity: 1 - settle(progress.value) }));
  const k = outline.width / width;
  const height = outline.height / k;
  const above = GAP + 4; // px of room above the tagline for the snakes' origin
  const below = 22; // px of room under the tagline for the arcs
  const snakes = useMemo(() => buildSnakes(width), [width]);
  return (
    <View style={{ width, height }} accessible accessibilityRole="text" accessibilityLabel={brandMotion.launchTagline}>
      <Svg width={width} height={height + above + below} style={{ position: 'absolute', top: -above }}
        viewBox={`0 ${(-above * k).toFixed(1)} ${outline.width} ${((height + above + below) * k).toFixed(1)}`}>
        {!landed && (
          <AnimatedG animatedProps={snakesProps}>
            {snakes.map((s, i) => <Snake key={i} s={s} progress={progress} color={color} />)}
          </AnimatedG>
        )}
        {landed ? (
          <G fill={color}>{outline.glyphs.map((d, i) => <Path key={i} d={d} />)}</G>
        ) : (
          <AnimatedG animatedProps={lettersProps} fill={color}>
            {outline.glyphs.map((d, i) => <Path key={i} d={d} />)}
          </AnimatedG>
        )}
      </Svg>
    </View>
  );
}
