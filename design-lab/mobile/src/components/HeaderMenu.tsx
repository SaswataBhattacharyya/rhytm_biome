/** Top-left Menu (Relay 31). Opens the side drawer; 48dp target. Free of ui.tsx imports. */
import { useRef } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useChrome } from '../navigation/chrome';
import { useAppTheme } from '../theme/ThemeProvider';
import type { ViewRef } from '../types/refs';

export function HeaderMenuButton() {
  const { colors } = useAppTheme();
  const { openDrawer, drawer } = useChrome();
  const ref = useRef<ViewRef>(null);
  return (
    <Pressable
      ref={ref}
      accessibilityRole="button"
      accessibilityLabel="Menu"
      accessibilityHint="Opens Shop, Learn and your account links"
      accessibilityState={{ expanded: drawer }}
      onPress={() => openDrawer(ref)}
      hitSlop={4}
      testID="header-menu"
      style={({ pressed }) => ({ width: 48, height: 48, marginRight: -10, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}
    >
      <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
        <Path d="M4 7h16M4 12h16M4 17h16" stroke={colors.text} strokeWidth={1.8} strokeLinecap="round" />
      </Svg>
    </Pressable>
  );
}
