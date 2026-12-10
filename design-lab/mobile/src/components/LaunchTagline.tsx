/**
 * Launch tagline: thin snake-like lines come out of RHYTHM in the wordmark
 * above, swoop down and, where each one lands, a thick ribbon sweeps along
 * part of a letter's outline. All the parts join into the tagline at once.
 * Ribbons are clipped to the glyphs, so the result is the exact Hanken
 * Grotesk tagline. Runs on the UI thread (Reanimated), so it stays smooth
 * while the app mounts behind the splash.
 */
import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing, useAnimatedProps, useSharedValue, withDelay, withTiming, type SharedValue,
} from 'react-native-reanimated';
import Svg, { ClipPath, Defs, Path } from 'react-native-svg';
import { brandMotion, launchTaglineOutline as outline } from '@rb-lab/shared';

const AnimatedPath = Animated.createAnimatedComponent(Path);

export const TAGLINE_DELAY_MS = 950;
export const TAGLINE_MS = 1600;
// Wider than any stem (font units) so the clipped ribbons cover the whole letter.
const RIBBON = 170;
// Thin travelling line: width and length in font units.
const LINE = 70;
const SNAKE = 1500;
// Fractions of the run: scattered starts, line travel, ribbon sweep.
const SCATTER = 0.14;
const TRAVEL = 0.5;
const SWEEP = 0.34;
const travelEase = Easing.inOut(Easing.quad);
const sweepEase = Easing.out(Easing.cubic);

// Geometry of the wordmark the lines come out of, relative to the tagline box
// (both centred in LaunchSplash): wordmark 254 × 21.6 px, GAP px above the tagline.
export const GAP = 18;
const WORD_W = 254;
const RHYTHM = [0.009, 0.553]; // RHYTHM's share of the wordmark width

type Pt = [number, number];
const cubicLength = (a: Pt, b: Pt, c: Pt, d: Pt) => {
  let len = 0; let prev = a;
  for (let i = 1; i <= 32; i++) {
    const t = i / 32; const u = 1 - t;
    const p: Pt = [0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]) as Pt;
    len += Math.hypot(p[0] - prev[0], p[1] - prev[1]); prev = p;
  }
  return len;
};

function buildSnakes(widthPx: number) {
  const k = outline.width / widthPx; // font units per px
  const pieces = outline.glyphs.flatMap((g, gi) => g.pieces.map((p) => {
    const [x, y] = p.d.slice(1).split(/[ A-Z]/).slice(0, 2).map(Number);
    return { ...p, gi, start: [x, y] as Pt };
  })).sort((a, b) => a.start[0] - b.start[0]);
  const left = ((widthPx - WORD_W) / 2 + RHYTHM[0] * WORD_W) * k;
  const right = ((widthPx - WORD_W) / 2 + RHYTHM[1] * WORD_W) * k;
  const oy = -(GAP + 1) * k; // just inside the bottom of RHYTHM
  return pieces.map((p, i) => {
    const o: Pt = [left + ((right - left) * (i + 0.5)) / pieces.length, oy];
    const s = p.start;
    // Swoop: drop out of the letter, dip under the line, rise into the start point.
    const c1: Pt = [o[0], o[1] + 900];
    const c2: Pt = [s[0] - (s[0] - o[0]) * 0.15, s[1] + 700];
    const lineLen = cubicLength(o, c1, c2, s);
    return {
      ...p,
      line: `M${o[0].toFixed(1)} ${o[1].toFixed(1)}C${c1.join(' ')} ${c2.map((v) => v.toFixed(1)).join(' ')} ${s.join(' ')}`,
      lineLen,
      delay: (((i * 37) % 13) / 13) * SCATTER,
      arrive: lineLen / (lineLen + SNAKE), // share of travel when the head reaches the letter
    };
  });
}

function Snake({ s, progress, color }: { s: ReturnType<typeof buildSnakes>[number]; progress: SharedValue<number>; color: string }) {
  const lineProps = useAnimatedProps(() => {
    const t = Math.min(1, Math.max(0, (progress.value - s.delay) / TRAVEL));
    // Dash of length SNAKE slides from before the start to past the end.
    return { strokeDashoffset: SNAKE - travelEase(t) * (s.lineLen + SNAKE), strokeOpacity: t > 0 && t < 1 ? 1 : 0 };
  });
  const ribbonProps = useAnimatedProps(() => {
    const begin = s.delay + TRAVEL * s.arrive;
    const t = Math.min(1, Math.max(0, (progress.value - begin) / SWEEP));
    return { strokeDashoffset: s.length * (1 - sweepEase(t)), strokeOpacity: t > 0 ? 1 : 0 };
  });
  return (
    <>
      <AnimatedPath d={s.line} fill="none" stroke={color} strokeWidth={LINE} strokeLinecap="round"
        strokeDasharray={[SNAKE, s.lineLen + SNAKE]} animatedProps={lineProps} />
      <AnimatedPath d={s.d} clipPath={`url(#rb-tag-${s.gi})`} fill="none"
        stroke={color} strokeWidth={RIBBON} strokeLinecap="round" strokeLinejoin="round"
        strokeDasharray={[s.length, s.length * 2]} animatedProps={ribbonProps} />
    </>
  );
}

export function LaunchTagline({ mode, color, width }: { mode: 'idle' | 'play' | 'done'; color: string; width: number }) {
  const progress = useSharedValue(0);
  useEffect(() => {
    if (mode === 'play') progress.value = withDelay(TAGLINE_DELAY_MS, withTiming(1, { duration: TAGLINE_MS, easing: Easing.linear }));
    else if (mode === 'done') progress.value = 1;
  }, [mode, progress]);
  const k = outline.width / width;
  const height = outline.height / k;
  const above = GAP + 4; // px of room above the tagline for the lines' origin
  const below = 24; // px of room under the tagline for the swoop
  const snakes = buildSnakes(width);
  return (
    <View style={{ width, height }} accessible accessibilityRole="text" accessibilityLabel={brandMotion.launchTagline}>
      <Svg width={width} height={height + above + below} style={{ position: 'absolute', top: -above }}
        viewBox={`0 ${(-above * k).toFixed(1)} ${outline.width} ${((height + above + below) * k).toFixed(1)}`}>
        <Defs>
          {outline.glyphs.map((g, i) => (
            <ClipPath key={i} id={`rb-tag-${i}`}><Path d={g.clip} /></ClipPath>
          ))}
        </Defs>
        {snakes.map((s, i) => <Snake key={i} s={s} progress={progress} color={color} />)}
      </Svg>
    </View>
  );
}
