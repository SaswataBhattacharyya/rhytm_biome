import { useEffect, useState, type ReactNode } from 'react';
import { AppState, Text, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import Animated, { cancelAnimation, Easing, useAnimatedProps, useSharedValue, withRepeat, withSequence, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { MICROBE_LOADER_BODY, MICROBE_LOADER_INK, MICROBE_LOADER_RIM, MICROBE_STILL_PHASE,
  microbeLapMs, microbeLoaderArtwork, type MicrobeLoaderSize } from '@rb-lab/shared';
import { F, useAppTheme } from '../theme/ThemeProvider';

const AnimatedGroup = Animated.createAnimatedComponent(G);
const samplesPerStroke = 100;

function sampleStroke(phases: number[], values: number[], curves: [number, number, number, number][]) {
  const easings = curves.map(curve => Easing.bezierFn(...curve));
  return Array.from({ length: samplesPerStroke + 1 }, (_, i) => {
    const time = i / samplesPerStroke;
    const segment = phases.findIndex(end => end > time) - 1;
    if (segment < 0) return values[values.length - 1];
    const fraction = (time - phases[segment]) / (phases[segment + 1] - phases[segment]);
    return values[segment] + (values[segment + 1] - values[segment]) * easings[segment](fraction);
  });
}

const orbit = sampleStroke([0, 0.4, 0.58, 1], [0, 0.1, 0.62, 1], [
  [0.3, 0.5, 0.6, 0.9], [0.6, 0.05, 0.75, 0.6], [0.12, 0.6, 0.5, 0.85],
]);
const ciliumPhases = [0, 0.2, 0.4, 0.58, 1];
const ciliumEasings: [number, number, number, number][] = [
  [0.35, 0, 0.45, 1], [0.3, 0, 0.5, 1], [0.55, 0, 0.35, 1], [0.3, 0, 0.6, 1],
];
const ciliumAngles = sampleStroke(ciliumPhases, [46, 10, -58, 54, 46], ciliumEasings);
const ciliumLengths = sampleStroke(ciliumPhases, [0.86, 0.58, 1, 1, 0.86], ciliumEasings);
const pulseEasings: [number, number, number, number][] = [[0.42, 0, 0.58, 1], [0.5, 0, 0.5, 1], [0, 0, 0.58, 1]];
const pulseX = sampleStroke([0, 0.4, 0.58, 1], [1, 0.95, 1.06, 1], pulseEasings);
const pulseY = sampleStroke([0, 0.4, 0.58, 1], [1, 1.08, 0.92, 1], pulseEasings);

function sample(values: number[], fraction: number) {
  'worklet';
  const position = fraction * samplesPerStroke;
  const index = Math.floor(position);
  return values[index] + (values[Math.min(index + 1, samplesPerStroke)] - values[index]) * (position - index);
}

function LoaderCilium({ cilium, phase, rim, width }: {
  cilium: (typeof microbeLoaderArtwork.compact.cilia)[number];
  phase: SharedValue<number>;
  rim: string;
  width: number;
}) {
  const { x, y, side, angleScale, lag, path } = cilium;
  const moving = useAnimatedProps(() => {
    const stroke = ((phase.value + MICROBE_STILL_PHASE) * 4 + 1 - lag) % 1;
    const angle = sample(ciliumAngles, stroke) * angleScale * Math.PI / 180;
    const length = sample(ciliumLengths, stroke);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return { opacity: 1, matrix: [cos * length, sin * length, -sin, cos, 0, 0] };
  });
  return (
    <G transform={`translate(${x} ${y}) rotate(${side * 90})`}>
      <AnimatedGroup animatedProps={moving}>
        <Path d={path} fill="none" stroke={rim} strokeWidth={width} strokeLinecap="round" />
      </AnimatedGroup>
    </G>
  );
}

export function MicrobeIcon({ size = 'compact', payment = false, rimColor }: {
  size?: MicrobeLoaderSize; payment?: boolean; rimColor?: string;
} = {}) {
  const art = microbeLoaderArtwork[size];
  const duration = microbeLapMs(payment);
  const { motionOff, theme, ready } = useAppTheme();
  const focused = useIsFocused();
  const [foreground, setForeground] = useState(AppState.currentState === 'active');
  const phase = useSharedValue(0);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => setForeground(state === 'active'));
    return () => subscription.remove();
  }, []);
  const moving = ready && focused && foreground && !motionOff;
  useEffect(() => {
    if (!moving) return;
    const lap = () => withTiming(1, { duration, easing: Easing.linear });
    const remaining = Math.max(0, 1 - phase.value);
    phase.value = remaining < 1
      ? withSequence(withTiming(1, { duration: duration * remaining, easing: Easing.linear }),
        withRepeat(withSequence(withTiming(0, { duration: 0 }), lap()), -1))
      : withRepeat(lap(), -1);
    return () => cancelAnimation(phase);
  }, [duration, moving, phase]);
  const lap = useAnimatedProps(() => {
    const stroke = ((phase.value + MICROBE_STILL_PHASE) % 1) * 4;
    const angle = (Math.floor(stroke) + sample(orbit, stroke % 1)) * Math.PI / 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return { opacity: 1, matrix: [cos, sin, -sin, cos, 50 * (1 - cos + sin), 50 * (1 - cos - sin)] };
  });
  const pulse = useAnimatedProps(() => {
    const stroke = ((phase.value + MICROBE_STILL_PHASE) * 4) % 1;
    return { opacity: 1, matrix: [sample(pulseX, stroke), 0, 0, sample(pulseY, stroke), 0, 0] };
  });
  const rim = rimColor ?? MICROBE_LOADER_RIM[theme];
  const ink = MICROBE_LOADER_INK[theme];
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" pointerEvents="none">
      <Svg width={art.size} height={art.size} viewBox="0 0 100 100">
        <AnimatedGroup animatedProps={lap}>
          {art.bubbles.map(bubble => (
            <Circle key={bubble.r} {...bubble} fill="none" stroke={rim} strokeWidth={art.bubbleWidth} />
          ))}
          <G transform={`translate(50 ${art.y}) rotate(8)`}>
            <AnimatedGroup animatedProps={pulse}>
              {art.cilia.map(cilium => (
                <LoaderCilium key={`${cilium.x}:${cilium.side}`} cilium={cilium} phase={phase} rim={rim} width={art.ciliaWidth} />
              ))}
              <Rect x={-art.rx} y={-art.ry} width={art.rx * 2} height={art.ry * 2} rx={art.ry}
                fill={MICROBE_LOADER_BODY} stroke={rim} strokeWidth={art.rimWidth} />
              {art.interior && <G>
                <Path d={art.interior.membrane} fill="none" stroke={rim} strokeWidth={0.9} strokeLinecap="round" opacity={0.38} />
                <Path d={art.interior.nucleoid} fill="none" stroke={ink} strokeWidth={1.4} strokeLinejoin="round" opacity={0.85} />
                {art.interior.granules.map(([cx, cy]) => <Circle key={cx} cx={cx} cy={cy} r={0.8} fill={ink} opacity={0.6} />)}
              </G>}
            </AnimatedGroup>
          </G>
        </AnimatedGroup>
      </Svg>
    </View>
  );
}

export function MicrobeLoading({ children, active = true, size = 'compact', payment = false }: {
  children: ReactNode; active?: boolean; size?: MicrobeLoaderSize; payment?: boolean;
}) {
  const { colors } = useAppTheme();
  const large = size === 'large';
  return (
    <View style={{ minHeight: large ? 160 : 32, flexDirection: large ? 'column' : 'row',
      justifyContent: large ? 'center' : 'flex-start', alignItems: 'center', gap: 8 }}>
      {active ? <MicrobeIcon size={size} payment={payment} /> : null}
      <Text style={{ flexShrink: 1, color: colors.text, fontFamily: F.regular, fontSize: 15, lineHeight: 22 }}
        accessibilityLiveRegion="polite">{children}</Text>
    </View>
  );
}
