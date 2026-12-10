/**
 * Header account control, as on the website: signed in, your profile picture
 * (photo, avatar or initials) opens Your account; signed out, a Sign in link.
 */
import { router } from 'expo-router';
import { Pressable, Text } from 'react-native';
import { useDaily } from '../data/DailyProvider';
import { F, useAppTheme } from '../theme/ThemeProvider';
import { UserAvatar } from './avatar';

export function HeaderAccountButton() {
  const { colors } = useAppTheme();
  const { session } = useDaily();
  if (session.status !== 'signedIn') {
    return (
      <Pressable accessibilityRole="link" accessibilityLabel="Sign in" onPress={() => router.push({ pathname: '/sign-in', params: { next: '/account' } })}
        hitSlop={6} testID="header-sign-in"
        style={({ pressed }) => ({ minHeight: 40, paddingHorizontal: 12, marginRight: 4, borderRadius: 20, borderWidth: 1.5, borderColor: colors.border, justifyContent: 'center', opacity: pressed ? 0.8 : 1 })}>
        <Text maxFontSizeMultiplier={1.3} style={{ fontFamily: F.semibold, fontSize: 14, color: colors.text }}>Sign in</Text>
      </Pressable>
    );
  }
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Your account" onPress={() => router.push('/account')} hitSlop={6} testID="header-account"
      style={({ pressed }) => ({ width: 44, height: 44, marginRight: 4, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.8 : 1 })}>
      <UserAvatar size={36} />
    </Pressable>
  );
}
