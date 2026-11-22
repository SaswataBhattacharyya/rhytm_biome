/**
 * Header Account control (Relay 12, plan 35): the avatar opens Account (the
 * Dashboard). Signed in it shows the account's initials; signed out a
 * neutral person mark. Labelled "Account" for TalkBack either way.
 */
import { router } from 'expo-router';
import { Pressable, Text } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { accountInitials } from '@rb-lab/shared';
import { useDaily } from '../data/DailyProvider';
import { F, useAppTheme } from '../theme/ThemeProvider';

export function HeaderAccountButton() {
  const { colors } = useAppTheme();
  const { session } = useDaily();
  const signedIn = session.status === 'signedIn';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Account"
      accessibilityHint={signedIn ? 'Opens your dashboard' : 'Sign in or change display settings'}
      onPress={() => router.push('/account')}
      style={({ pressed }) => ({
        width: 48,
        height: 48,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1.5,
        borderColor: signedIn ? colors.textSecondary : colors.border,
        backgroundColor: colors.surfaceRaised,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      {signedIn ? (
        <Text maxFontSizeMultiplier={1.3} style={{ fontFamily: F.semibold, fontSize: 15, color: colors.text }}>
          {accountInitials(session.email)}
        </Text>
      ) : (
        <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={colors.textSecondary} strokeWidth={1.7} strokeLinecap="round">
          <Circle cx={12} cy={8.5} r={3.5} />
          <Path d="M5 19.5c1.2-3.4 3.8-5 7-5s5.8 1.6 7 5" />
        </Svg>
      )}
    </Pressable>
  );
}
