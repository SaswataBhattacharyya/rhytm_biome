/**
 * Launch tagline: each letter is traced by a line that slides in along its
 * outline (staggered left to right), then the letters fill. One Animated
 * value drives it: 0 = nothing drawn, 1 = fully drawn and filled.
 */
import { Animated } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { brandMotion, launchTaglineOutline as outline } from '@rb-lab/shared';

const AnimatedPath = Animated.createAnimatedComponent(Path);

// Fraction of the run used for tracing; the rest fades the fill in.
const TRACE_END = 0.82;
// Each letter's trace takes this fraction of the tracing window.
const LETTER = 0.38;

export function LaunchTagline({ progress, color, width }: { progress: Animated.Value; color: string; width: number }) {
  const n = outline.glyphs.length;
  const step = (1 - LETTER) / Math.max(1, n - 1);
  const fill = progress.interpolate({ inputRange: [TRACE_END, 1], outputRange: [0, 1], extrapolate: 'clamp' });
  const line = progress.interpolate({ inputRange: [TRACE_END, 1], outputRange: [1, 0], extrapolate: 'clamp' });
  return (
    <Svg width={width} height={(width * outline.height) / outline.width}
      viewBox={`0 0 ${outline.width} ${outline.height}`}
      accessible accessibilityRole="text" accessibilityLabel={brandMotion.launchTagline}>
      {outline.glyphs.map((g, i) => {
        const start = i * step * TRACE_END;
        const end = start + LETTER * TRACE_END;
        return (
          <AnimatedPath key={i} d={g.d} fill={color} fillOpacity={fill}
            stroke={color} strokeOpacity={line} strokeWidth={22} strokeLinecap="butt" strokeLinejoin="round"
            strokeDasharray={[g.length, g.length]}
            strokeDashoffset={progress.interpolate({ inputRange: [start, end], outputRange: [g.length, 0], extrapolate: 'clamp' })} />
        );
      })}
    </Svg>
  );
}
