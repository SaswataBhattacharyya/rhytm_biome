/** Avatar presets (shared list) drawn with react-native-svg, and the account avatar. */
import { Image, Text, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { AVATAR_PRESETS, accountInitials } from '@rb-lab/shared';
import { useDaily } from '../data/DailyProvider';
import { useProfile } from '../data/previewStores';
import { F, useAppTheme } from '../theme/ThemeProvider';

export function PresetArt({ id, size }: { id: string; size: number }) {
  const p = AVATAR_PRESETS.find((x) => x.id === id) ?? AVATAR_PRESETS[0];
  const f = p.fg;
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Rect width={48} height={48} fill={p.bg} />
      {p.motif === 'cells' && (<G fill="none" stroke={f} strokeWidth={2.4}><Ellipse cx={19} cy={21} rx={9} ry={7} /><Ellipse cx={30} cy={29} rx={8} ry={6} /><Circle cx={19} cy={21} r={2} fill={f} /><Circle cx={30} cy={29} r={2} fill={f} /></G>)}
      {p.motif === 'sun' && (<G fill={f}><Circle cx={24} cy={24} r={7} />{Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return <Circle key={i} cx={24 + Math.cos(a) * 13} cy={24 + Math.sin(a) * 13} r={2.2} />; })}</G>)}
      {p.motif === 'rings' && (<G fill="none" stroke={f} strokeWidth={2.4}><Circle cx={24} cy={24} r={5} /><Circle cx={24} cy={24} r={11} /><Circle cx={24} cy={24} r={17} opacity={0.5} /></G>)}
      {p.motif === 'wave' && (<G fill="none" stroke={f} strokeWidth={2.6} strokeLinecap="round"><Path d="M8 19c4-4 8-4 12 0s8 4 12 0 8-4 8-4" /><Path d="M8 27c4-4 8-4 12 0s8 4 12 0 8-4 8-4" /><Path d="M8 35c4-4 8-4 12 0s8 4 12 0 8-4 8-4" opacity={0.5} /></G>)}
      {p.motif === 'dots' && (<G fill={f}>{[0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => <Circle key={`${r}${c}`} cx={14 + c * 10} cy={14 + r * 10} r={(r + c) % 2 ? 2.2 : 3.2} />))}</G>)}
      {p.motif === 'spiral' && (<Path d="M24 24m0-2a2 2 0 1 1-2 2 5 5 0 0 1 5-5 8 8 0 0 1 8 8 11 11 0 0 1-11 11 14 14 0 0 1-14-14" fill="none" stroke={f} strokeWidth={2.6} strokeLinecap="round" />)}
      {p.motif === 'leaf' && (<G fill="none" stroke={f} strokeWidth={2.6} strokeLinecap="round"><Path d="M13 35C13 21 22 13 36 13c0 14-8 22-22 22z" fill={f} fillOpacity={0.18} /><Path d="M14 34l14-14" /></G>)}
      {p.motif === 'drop' && (<Path d="M24 11c6 8 10 13 10 18a10 10 0 0 1-20 0c0-5 4-10 10-18z" fill={f} fillOpacity={0.85} />)}
    </Svg>
  );
}

export function UserAvatar({ size = 44 }: { size?: number }) {
  const { colors } = useAppTheme();
  const { session } = useDaily();
  const profile = useProfile(session.status === 'signedIn' ? session.userId : null);
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center',
      borderWidth: profile.avatar || profile.photo ? 0 : 1.5, borderColor: colors.textSecondary, backgroundColor: colors.surfaceRaised }}>
      {profile.photo ? <Image source={{ uri: profile.photo }} style={{ width: size, height: size }} accessibilityIgnoresInvertColors /> : profile.avatar ? <PresetArt id={profile.avatar} size={size} /> : (
        <Text maxFontSizeMultiplier={1.3} style={{ fontFamily: F.semibold, fontSize: size * 0.32, color: colors.text }}>{accountInitials(session.email)}</Text>
      )}
    </View>
  );
}
