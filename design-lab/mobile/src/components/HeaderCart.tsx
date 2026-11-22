/**
 * Header cart button (Relay 09). Kept free of ui.tsx imports so AppHeader can
 * use it without a require cycle. 48dp target; the count is in the label.
 */
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { cartCount } from '@rb-lab/shared';
import { useCart } from '../data/CartProvider';
import { useDaily } from '../data/DailyProvider';
import { F, useAppTheme } from '../theme/ThemeProvider';

export function HeaderCartButton() {
  const { colors } = useAppTheme();
  const { backend, state } = useCart();
  const { session } = useDaily();
  if (!backend) return null;
  const n = session.status === 'signedIn' ? cartCount(state?.cart ?? null) : 0;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={n ? `Cart, ${n} ${n === 1 ? 'item' : 'items'}` : 'Cart'}
      onPress={() => router.push('/cart')}
      hitSlop={6}
      style={({ pressed }) => ({ minWidth: 48, minHeight: 48, marginRight: 8, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.8 : 1 })}
    >
      <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
        <Path d="M5 8h14l-1.2 11.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8L5 8Z" stroke={colors.text} strokeWidth={1.6} strokeLinejoin="round" />
        <Path d="M9 8V6.5a3 3 0 0 1 6 0V8" stroke={colors.text} strokeWidth={1.6} strokeLinecap="round" />
      </Svg>
      {n ? (
        <View
          importantForAccessibility="no-hide-descendants"
          style={{ position: 'absolute', top: 4, right: 2, minWidth: 18, height: 18, paddingHorizontal: 4, borderRadius: 9, backgroundColor: colors.action, alignItems: 'center', justifyContent: 'center' }}
        >
          <Text maxFontSizeMultiplier={1.3} style={{ fontFamily: F.mono, fontSize: 11, lineHeight: 14, color: colors.onAction }}>
            {n}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}
