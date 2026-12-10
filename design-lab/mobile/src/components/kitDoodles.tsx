/**
 * Kit finder doodles for the app: the same placeholder scenes as the
 * website (web/components/kitfinder/doodles.tsx), drawn with
 * react-native-svg. Each answer remounts the scene, which pops in with a
 * jelly spring and a ring of dots; the scene then floats gently. Swap any
 * scene in SCENES for hand-drawn art without touching the questionnaire.
 */
import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect, Text as SvgText } from 'react-native-svg';
import { useAppTheme } from '../theme/ThemeProvider';

type Scene = (option: string | null) => ReactNode;

const INK = '#24312b';
const TINTS: Record<string, string> = {
  me: '#f3c9a8', couple: '#f2b8c6', baby: '#c9e0f5', pet: '#d9e8c4',
  gut: '#f6d98b', vaginal: '#e6c6ef', intimate: '#f2b8c6', skin: '#f3d1b5', scalp: '#c7dcef',
  yes: '#cfe8d3', no: '#f0d6c8', unsure: '#e4e0f3', skip: '#e4e0f3',
  glp1: '#c9e0f5', protein: '#f6d98b', neither: '#d9e8c4',
  acne: '#f3c0b0', general: '#f3d9bd',
  once: '#f6d98b', track: '#cfe8d3', routine: '#c9e0f5',
  none: '#cfe8d3',
};
export const tintFor = (option: string | null) => (option && TINTS[option]) || '#e3ece6';

const person = (x: number, s = 1, fill = '#fff') => (
  <G transform={`translate(${x} ${120 - 40 * s}) scale(${s})`}>
    <Circle cx="0" cy="0" r="16" fill={fill} stroke={INK} strokeWidth="3" />
    <Path d="M-26 62c2-26 12-38 26-38s24 12 26 38" fill={fill} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
    <Circle cx="-5" cy="-2" r="2" fill={INK} /><Circle cx="5" cy="-2" r="2" fill={INK} />
    <Path d="M-5 6q5 4 10 0" stroke={INK} strokeWidth="2.4" fill="none" strokeLinecap="round" />
  </G>
);
const heart = (x: number, y: number, s = 1) => (
  <G transform={`translate(${x} ${y}) scale(${s})`}>
    <Path d="M0 6C-6-2-16 2-12 10 -9 16 0 22 0 22s9-6 12-12C16 2 6-2 0 6z" fill="#e0657e" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
  </G>
);
const question = (x: number, y: number) => (
  <SvgText x={x} y={y} fontSize="44" fontWeight="700" fill={INK} textAnchor="middle">?</SvgText>
);
const check = (x: number, y: number) => <Path d={`M${x - 16} ${y}l11 11 22-24`} stroke="#2f7d55" strokeWidth="7" fill="none" strokeLinecap="round" strokeLinejoin="round" />;

export const SCENES: Record<string, Scene> = {
  who: (o) => (
    <G>
      {o === 'couple' ? (<>{person(82)}{person(158)}{heart(120, 54, 1)}</>) : null}
      {o === 'baby' ? (<>{person(100, 1)}<G>{person(156, 0.6, '#fff6d8')}</G></>) : null}
      {o === 'pet' ? (
        <G transform="translate(120 128)"><G>
          <Ellipse cx="0" cy="18" rx="34" ry="26" fill="#fff" stroke={INK} strokeWidth="3" />
          {[-30, -12, 12, 30].map((x, i) => <Ellipse key={x} cx={x} cy={i % 3 ? -28 : -14} rx="11" ry="14" fill="#fff" stroke={INK} strokeWidth="3" />)}
        </G></G>
      ) : null}
      {o === 'me' || !o ? (<>{person(120)}{o ? null : question(178, 70)}</>) : null}
    </G>
  ),
  area: (o) => (
    <G transform="translate(120 120)">
      {o === 'gut' || !o ? <Path d="M-40-30h70a14 14 0 0 1 0 28h-60a14 14 0 0 0 0 28h62a14 14 0 0 1 0 28H-30" fill="none" stroke={INK} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" /> : null}
      {o === 'vaginal' || o === 'intimate' ? (
        <G>
          {[0, 60, 120, 180, 240, 300].map((a) => <Ellipse key={a} cx="0" cy="-30" rx="16" ry="28" transform={`rotate(${a})`} fill={o === 'intimate' ? '#f7c9d4' : '#ecd5f3'} stroke={INK} strokeWidth="3" />)}
          <Circle r="16" fill="#f6d98b" stroke={INK} strokeWidth="3" />
        </G>
      ) : null}
      {o === 'skin' ? (
        <G><Circle r="54" fill="#f9e2cf" stroke={INK} strokeWidth="3" /><Circle cx="-18" cy="-8" r="4" fill={INK} /><Circle cx="18" cy="-8" r="4" fill={INK} />
          <Path d="M-16 18q16 14 32 0" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
          <Circle cx="40" cy="-44" r="6" fill="#fff" stroke={INK} strokeWidth="2" /></G>
      ) : null}
      {o === 'scalp' ? (
        <G><Path d="M-50 30a50 50 0 0 1 100 0z" fill="#f9e2cf" stroke={INK} strokeWidth="3" />
          {[-36, -18, 0, 18, 36].map((x) => <Path key={x} d={`M${x} ${-Math.sqrt(2500 - x * x) + 32}q8-26-4-44`} stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />)}</G>
      ) : null}
    </G>
  ),
  gut_symptoms: (o) => (
    <G transform="translate(120 132)">
      <Ellipse rx="60" ry="48" fill="#fff" stroke={INK} strokeWidth="3" />
      <Path d="M-30-6q10-12 20 0t20 0 20 0" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
      {o === 'none' ? check(0, 16) : Array.from({ length: o === 'bloating' || o === 'gas' ? 6 : 3 }, (_, i) => (
        <Circle key={i} cx={-40 + i * 16} cy={-60} r={5 + (i % 3) * 2} fill="#fff" stroke={INK} strokeWidth="2.4" />
      ))}
    </G>
  ),
  gut_context: (o) => (
    <G transform="translate(120 124)">
      {o === 'protein' ? (
        <G><Rect x="-56" y="-8" width="112" height="16" rx="8" fill="#fff" stroke={INK} strokeWidth="3" />
          {[-56, 40].map((x) => <Rect key={x} x={x} y="-30" width="16" height="60" rx="6" fill="#f6d98b" stroke={INK} strokeWidth="3" />)}</G>
      ) : o === 'glp1' ? (
        <G transform="rotate(-30)"><Rect x="-60" y="-14" width="96" height="28" rx="10" fill="#fff" stroke={INK} strokeWidth="3" />
          <Rect x="-30" y="-14" width="30" height="28" fill="#c9e0f5" stroke={INK} strokeWidth="3" /><Path d="M36 0h26" stroke={INK} strokeWidth="4" strokeLinecap="round" /></G>
      ) : (
        <Path d="M0 50C-40 20-30-40 30-50 40 0 20 40 0 50zM0 50 18-30" fill="#d9e8c4" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      )}
    </G>
  ),
  partner: (o) => (
    <G>{o === 'no' ? heart(120, 96, 2) : (<>{heart(96, 96, 1.6)}{heart(146, 92, 1.6)}</>)}{o === 'skip' ? question(186, 80) : null}</G>
  ),
  after_sex: (o) => (
    <G transform="translate(120 120)">
      <Circle r="52" fill="#fff" stroke={INK} strokeWidth="3" />
      <Path d="M0 0V-36M0 0l24 12" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      {o === 'yes' ? <Circle cx="40" cy="-40" r="10" fill="#e0657e" stroke={INK} strokeWidth="2" /> : null}
      {o === 'unsure' ? question(62, -30) : null}
    </G>
  ),
  partner_test: (o) => <G>{person(90)}{o === 'yes' ? person(160) : o === 'unsure' ? question(160, 110) : null}</G>,
  skin_focus: (o) => (
    <G transform="translate(120 120)">
      <Circle r="56" fill="#f9e2cf" stroke={INK} strokeWidth="3" />
      <Circle cx="-18" cy="-10" r="4" fill={INK} /><Circle cx="18" cy="-10" r="4" fill={INK} />
      <Path d="M-16 18q16 12 32 0" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
      {o === 'acne' ? [[-30, 10], [32, 6], [-8, -32], [26, -30]].map(([x, y]) => <Circle key={`${x}${y}`} cx={x} cy={y} r="4.5" fill="#e07a6a" />) : null}
      {o === 'general' ? [[-60, -50], [64, -40], [54, 54]].map(([x, y]) => <Path key={`${x}${y}`} d={`M${x} ${y - 10}v20M${x - 10} ${y}h20`} stroke="#d9a23a" strokeWidth="3" strokeLinecap="round" />) : null}
    </G>
  ),
  goal: (o) => (
    <G transform="translate(120 120)">
      <Rect x="-64" y="-52" width="128" height="104" rx="14" fill="#fff" stroke={INK} strokeWidth="3" />
      {o === 'track' ? <Path d="M-48 30-20 6 4 18 44-28" fill="none" stroke="#2f7d55" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" /> : null}
      {o === 'routine' ? <Path d="M-24-10a26 26 0 1 1 6 30M-30 24l12-4-4-12" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /> : null}
      {o === 'once' ? <Circle r="14" fill="#f6d98b" stroke={INK} strokeWidth="3" /> : null}
      {o === 'unsure' || !o ? question(0, 16) : null}
    </G>
  ),
  safety: (o) => (
    <G transform="translate(120 120)">
      <Path d="M0-60 48-42v32C48 22 26 48 0 60-26 48-48 22-48-10v-32z" fill="#fff" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      {o === 'none' ? check(0, 0) : o ? <Path d="M0-26v28M0 18v2" stroke="#c2563f" strokeWidth="8" strokeLinecap="round" /> : null}
    </G>
  ),
};

/** Intro and result scene: a friendly microbe. */
const microbe = (
  <G transform="translate(120 120)"><G>
    <Path d="M-50 0c0-34 24-56 54-52 30 4 50 28 44 56-6 30-34 46-60 40C-38 38-50 22-50 0z" fill="#dfe9e1" stroke={INK} strokeWidth="3" />
    <Circle cx="-12" cy="-6" r="5" fill={INK} /><Circle cx="14" cy="-6" r="5" fill={INK} />
    <Path d="M-10 12q12 10 24 0" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
    {[[-58, -30], [56, -36], [62, 30], [-50, 44]].map(([x, y]) => <Circle key={`${x}${y}`} cx={x} cy={y} r="5" fill="#f6d98b" stroke={INK} strokeWidth="2" />)}
  </G></G>
);


/** One answer's scene: jelly pop on mount, then a slow float. */
function SceneMotion({ children, size, burst }: { children: ReactNode; size: number; burst: boolean }) {
  const { motionOff } = useAppTheme();
  const pop = useRef(new Animated.Value(motionOff ? 1 : 0)).current;
  const float = useRef(new Animated.Value(0)).current;
  const ring = useRef(new Animated.Value(motionOff ? 1 : 0)).current;
  useEffect(() => {
    if (motionOff) return;
    Animated.spring(pop, { toValue: 1, friction: 4, tension: 140, useNativeDriver: true }).start();
    Animated.timing(ring, { toValue: 1, duration: 650, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(float, { toValue: 1, duration: 1600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(float, { toValue: 0, duration: 1600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [motionOff, pop, float, ring]);
  const sx = pop.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] });
  const sy = pop.interpolate({ inputRange: [0, 1], outputRange: [0.75, 1] });
  const rot = pop.interpolate({ inputRange: [0, 1], outputRange: ['-10deg', '0deg'] });
  const ty = float.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.03] });
  return (
    <View style={{ position: 'absolute', width: size, height: size }} pointerEvents="none">
      <Animated.View style={{ position: 'absolute', width: size, height: size, transform: [{ translateY: ty }, { scaleX: sx }, { scaleY: sy }, { rotate: rot }] }}>
        <Svg width={size} height={size} viewBox="0 0 240 240">{children}</Svg>
      </Animated.View>
      {burst && !motionOff ? Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2; const r = size * 0.4; const d = size * 0.07;
        return (
          <Animated.View key={i} style={{
            position: 'absolute', width: 7, height: 7, borderRadius: 4, backgroundColor: INK,
            left: size / 2 + Math.cos(a) * r - 3.5, top: size * 0.517 + Math.sin(a) * r - 3.5,
            opacity: ring.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.8, 0] }),
            transform: [
              { translateX: ring.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(a) * d] }) },
              { translateY: ring.interpolate({ inputRange: [0, 1], outputRange: [0, Math.sin(a) * d] }) },
            ],
          }} />
        );
      }) : null}
    </View>
  );
}

export function Doodle({ question, option, size = 200 }: { question: string | null; option: string | null; size?: number }) {
  const scene = question ? SCENES[question] : undefined;
  return (
    <View style={{ width: size, height: size }} accessible={false} importantForAccessibility="no-hide-descendants">
      <Svg width={size} height={size} viewBox="0 0 240 240" style={{ position: 'absolute' }}>
        <Circle cx="120" cy="124" r="96" fill={tintFor(option)} />
      </Svg>
      <SceneMotion key={`${question}:${option}`} size={size} burst={!!option}>{scene ? scene(option) : microbe}</SceneMotion>
    </View>
  );
}
