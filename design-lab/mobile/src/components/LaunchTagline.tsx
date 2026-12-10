/**
 * Launch tagline: every letter is built at once from a few "snakes". Each
 * snake starts as a dot, stretches into a thick ribbon and sweeps along part
 * of the letter's outline; the parts join into the letter. Ribbons are clipped
 * to the glyph, so the result is the exact Hanken Grotesk tagline. Runs on the
 * UI thread (Reanimated), so it stays smooth while the app mounts behind it.
 */
import { useEffect } from 'react';
import Animated, {
  Easing, useAnimatedProps, useSharedValue, withDelay, withTiming, type SharedValue,
} from 'react-native-reanimated';
import Svg, { ClipPath, Defs, Path } from 'react-native-svg';
import { brandMotion, launchTaglineOutline as outline } from '@rb-lab/shared';

const AnimatedPath = Animated.createAnimatedComponent(Path);

// Each snake runs for this fraction of the whole; start times are spread over the rest.
const RUN = 0.7;
// Wider than any stem (font units) so the clipped ribbons cover the whole letter.
const RIBBON = 170;
export const TAGLINE_DELAY_MS = 800;
export const TAGLINE_MS = 1000;
const sweep = Easing.inOut(Easing.cubic);

const snakes = outline.glyphs.flatMap((g, gi) => g.pieces.map((p) => ({ ...p, gi })))
  // Deterministic scatter of start times so the parts don't move in lockstep.
  .map((p, k) => ({ ...p, delay: (((k * 37) % 11) / 11) * (1 - RUN) }));

function Snake({ d, length, gi, delay, progress, color }: {
  d: string; length: number; gi: number; delay: number; progress: SharedValue<number>; color: string;
}) {
  const animatedProps = useAnimatedProps(() => {
    const t = Math.min(1, Math.max(0, (progress.value - delay) / RUN));
    return { strokeDashoffset: length * (1 - sweep(t)), strokeOpacity: t > 0 ? 1 : 0 };
  });
  return (
    <AnimatedPath d={d} clipPath={`url(#rb-tag-${gi})`} fill="none"
      stroke={color} strokeWidth={RIBBON} strokeLinecap="round" strokeLinejoin="round"
      strokeDasharray={[length, length * 2]} animatedProps={animatedProps} />
  );
}

export function LaunchTagline({ mode, color, width }: { mode: 'idle' | 'play' | 'done'; color: string; width: number }) {
  const progress = useSharedValue(0);
  useEffect(() => {
    if (mode === 'play') progress.value = withDelay(TAGLINE_DELAY_MS, withTiming(1, { duration: TAGLINE_MS, easing: Easing.linear }));
    else if (mode === 'done') progress.value = 1;
  }, [mode, progress]);
  return (
    <Svg width={width} height={(width * outline.height) / outline.width}
      viewBox={`0 0 ${outline.width} ${outline.height}`}
      accessible accessibilityRole="text" accessibilityLabel={brandMotion.launchTagline}>
      <Defs>
        {outline.glyphs.map((g, i) => (
          <ClipPath key={i} id={`rb-tag-${i}`}><Path d={g.clip} /></ClipPath>
        ))}
      </Defs>
      {snakes.map((p, k) => (
        <Snake key={k} d={p.d} length={p.length} gi={p.gi} delay={p.delay} progress={progress} color={color} />
      ))}
    </Svg>
  );
}
