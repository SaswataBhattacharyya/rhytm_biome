/**
 * Relay 31 · quiet “How it works” link for solution, kit, product and combo
 * details, and the matching video guide during kit registration and sample
 * return (`anchor` scrolls the guide to that walkthrough).
 */
import { router } from 'expo-router';
import { Pressable } from 'react-native';
import type { GuideAnchor } from '@rb-lab/shared';
import { useAppTheme } from '../theme/ThemeProvider';
import { Chevron } from './FeaturedBanner';
import { Txt } from './ui';

export function GuideLink({ anchor, label }: { anchor?: GuideAnchor; label?: string }) {
  const { colors } = useAppTheme();
  const text = label ?? (anchor === 'register' ? 'Video guide: register your kit' : anchor === 'return' ? 'Video guide: send your sample back' : 'How it works');
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={text} hitSlop={4} testID={`guide-${anchor ?? 'how'}`}
      onPress={() => router.push({ pathname: '/help/[topic]', params: { topic: 'how-it-works', ...(anchor ? { guide: anchor } : {}) } })}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 44, alignSelf: 'flex-start', opacity: pressed ? 0.7 : 1 })}>
      <Txt variant="label" tone="secondary" style={{ textDecorationLine: 'underline' }}>{text}</Txt>
      <Chevron dir="right" color={colors.textSecondary} size={14} />
    </Pressable>
  );
}
