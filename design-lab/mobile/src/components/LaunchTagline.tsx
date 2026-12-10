/**
 * Launch tagline: each letter starts as a dot that stretches into a thick
 * ribbon and sweeps around the letter's outline into place, staggered left
 * to right. The ribbon is clipped to the letter, so it lands as the exact
 * Hanken Grotesk glyph. Runs on the UI thread (Reanimated), so it stays
 * smooth while the app mounts behind the splash.
 */
import { useEffect } from 'react';
import Animated, {
  Easing, interpolate, useAnimatedProps, useSharedValue, withDelay, withTiming, type SharedValue,
} from 'react-native-reanimated';
import Svg, { ClipPath, Defs, Path } from 'react-native-svg';
import { brandMotion, launchTaglineOutline as outline } from '@rb-lab/shared';

const AnimatedPath = Animated.createAnimatedComponent(Path);

// Each letter's sweep takes this fraction of the run; starts are staggered evenly.
const LETTER = 0.34;
// Wider than any stem (font units) so the clipped ribbon covers the whole letter.
const RIBBON = 170;
export const TAGLINE_DELAY_MS = 900;
export const TAGLINE_MS = 1900;
const sweep = Easing.inOut(Easing.cubic);

function Letter({ d, length, index, count, progress, color }: {
  d: string; length: number; index: number; count: number; progress: SharedValue<number>; color: string;
}) {
  const step = (1 - LETTER) / Math.max(1, count - 1);
  const start = index * step;
  const animatedProps = useAnimatedProps(() => {
    const t = Math.min(1, Math.max(0, (progress.value - start) / LETTER));
    return {
      strokeDashoffset: length * (1 - sweep(t)),
      strokeOpacity: interpolate(progress.value, [start, start + 0.001], [0, 1], 'clamp'),
    };
  });
  return (
    <AnimatedPath d={d} clipPath={`url(#rb-tag-${index})`} fill="none"
      stroke={color} strokeWidth={RIBBON} strokeLinecap="round" strokeLinejoin="round"
      strokeDasharray={[length, length]} animatedProps={animatedProps} />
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
          <ClipPath key={i} id={`rb-tag-${i}`}><Path d={g.d} /></ClipPath>
        ))}
      </Defs>
      {outline.glyphs.map((g, i) => (
        <Letter key={i} d={g.d} length={g.length} index={i} count={outline.glyphs.length} progress={progress} color={color} />
      ))}
    </Svg>
  );
}
