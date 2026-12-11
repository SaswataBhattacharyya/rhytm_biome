import { Tabs } from 'expo-router';
import { StyleSheet, Text } from 'react-native';
import { Icon } from '../../src/components/art';
import { F, useAppTheme } from '../../src/theme/ThemeProvider';

/**
 * Five tabs (relay/APP_STRUCTURE_PLAN.md): Home · Solutions · Shop · Log ·
 * Account. Home is the launch tab. Shop keeps the `/marketplace` route so
 * every existing link and `?filter=` still works. Reports and Progress live
 * inside Account; the kit finder is a full-screen flow outside the tabs.
 */
export default function TabsLayout() {
  const { colors } = useAppTheme();
  return (
    <Tabs
      backBehavior="history"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.text,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border, minHeight: 60 },
        tabBarLabel: ({ color, children, focused }) => (
          <Text maxFontSizeMultiplier={1.15} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}
            style={[styles.tabLabel, { color }, focused && { fontFamily: F.semibold }]}>{children}</Text>
        ),
        tabBarItemStyle: { paddingTop: 3 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'Home', tabBarIcon: ({ color, focused }) => <Icon name="home" color={color as string} filled={focused} size={23} /> }}
      />
      <Tabs.Screen
        name="solutions"
        options={{ title: 'Solutions', tabBarIcon: ({ color, focused }) => <Icon name="solutions" color={color as string} filled={focused} size={23} /> }}
      />
      <Tabs.Screen
        name="marketplace"
        options={{ title: 'Shop', tabBarIcon: ({ color, focused }) => <Icon name="bag" color={color as string} filled={focused} size={23} /> }}
      />
      <Tabs.Screen
        name="log"
        options={{ title: 'Log', tabBarIcon: ({ color, focused }) => <Icon name="log" color={color as string} filled={focused} size={24} /> }}
      />
      <Tabs.Screen
        name="account"
        options={{ title: 'Account', tabBarIcon: ({ color, focused }) => <Icon name="account" color={color as string} filled={focused} size={23} /> }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabLabel: { fontFamily: F.medium, fontSize: 12, lineHeight: 15, textAlign: 'center' },
});
