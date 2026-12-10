import { Animated, StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { brandIcons } from '@rb-lab/shared';

export function BrandIcon({ name, color, size, turn, degrees = 120 }: {
  name: keyof typeof brandIcons;
  color: string;
  size: number;
  turn?: Animated.Value;
  /** How far the dot ring turns (the arcs turn the other way) over one 0→1 run of `turn`. */
  degrees?: number;
}) {
  const layers = brandIcons[name];
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" style={{ width: size, height: size }}>
      {(['dots', 'arcs', 'core'] as const).map((layer) => (
        <Animated.View key={layer} style={[
          StyleSheet.absoluteFill,
          turn && layer !== 'core' && { transform: [{
            rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${layer === 'dots' ? degrees : -degrees}deg`] }),
          }] },
        ]}>
          <SvgXml width={size} height={size} xml={`<svg viewBox="0 0 100 100"><g fill="${color}">${layers[layer].replaceAll('currentColor', color)}</g></svg>`} />
        </Animated.View>
      ))}
    </View>
  );
}
