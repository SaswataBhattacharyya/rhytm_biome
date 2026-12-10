import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { router, Stack, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, Platform, Pressable, StyleSheet, View, useColorScheme } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ChatLauncher, MenuDrawer, SupportSheet } from '../src/components/AppChrome';
import { LaunchSplash } from '../src/components/LaunchSplash';
import { Txt } from '../src/components/ui';
import { CartProvider } from '../src/data/CartProvider';
import { CareProvider } from '../src/data/CareProvider';
import { CatalogProvider } from '../src/data/CatalogProvider';
import { DailyProvider } from '../src/data/DailyProvider';
import { TestIntroProvider } from '../src/data/TestIntroProvider';
import { coldBackDestinations } from '../src/navigation/back';
import { ChromeProvider } from '../src/navigation/chrome';
import { AppThemeProvider, F, useAppTheme } from '../src/theme/ThemeProvider';
import { dlog, PERF_BUDGET_MS, setDebugScreen, sinceStartMs } from '@rb-lab/shared/src/debug/logger';

// Debug logging: development builds, or preview builds made with EXPO_PUBLIC_RB_DEBUG=1.
// In store builds this condition is false at build time, so the debug module is not
// bundled at all and every `dlog.*` call is stripped (plugins/babel-strip-debug.cjs).
if (__DEV__ || process.env.EXPO_PUBLIC_RB_DEBUG === '1') {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('../src/debug/setup').startDebug();
}

SplashScreen.preventAutoHideAsync().catch(() => {});

function Navigation() {
  const { theme, colors, ready, motionOff } = useAppTheme();
  const system = useColorScheme();
  const [opening, setOpening] = useState(true);
  const finishOpening = useCallback(() => {
    setOpening(false);
    requestAnimationFrame(() => dlog.info('app', 'first-screen', { sinceJsStartMs: sinceStartMs() }));
  }, []);
  const routeName = useSegments().join('/');
  const [fontsLoaded, fontError] = useFonts({
    [F.regular]: require('../assets/fonts/HankenGrotesk-Regular.ttf'),
    [F.medium]: require('../assets/fonts/HankenGrotesk-Medium.ttf'),
    [F.semibold]: require('../assets/fonts/HankenGrotesk-SemiBold.ttf'),
    [F.bold]: require('../assets/fonts/HankenGrotesk-Bold.ttf'),
    [F.mono]: require('../assets/fonts/IBMPlexMono-Medium.ttf'),
  });
  const done = (fontsLoaded || !!fontError) && ready;
  useEffect(() => {
    if (done) dlog.info('app', 'fonts-and-theme-ready', { sinceJsStartMs: sinceStartMs(), ok: !fontError });
  }, [done, fontError]);

  // Every screen change, with where it came from and how long it took to draw.
  const lastRoute = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!routeName) return; // navigation not mounted yet
    const from = lastRoute.current;
    lastRoute.current = routeName;
    setDebugScreen(routeName);
    const start = performance.now();
    requestAnimationFrame(() => dlog.timed('nav', 'screen', performance.now() - start,
      { to: routeName, from: from ?? 'cold-start' }, PERF_BUDGET_MS.screen));
  }, [routeName]);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const fallback = coldBackDestinations[routeName];
    if (!fallback) return;
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      if (router.canGoBack()) return false;
      router.replace(fallback);
      return true;
    });
    return () => listener.remove();
  }, [routeName]);

  if (!ready) return null;

  const base = theme === 'dark' ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: {
      ...base.colors,
      background: colors.canvas,
      card: colors.surface,
      text: colors.text,
      border: colors.border,
      primary: colors.textSecondary,
    },
  };

  return (
    <ThemeProvider value={navTheme}>
      <StatusBar style={(opening ? system === 'dark' : theme === 'dark') ? 'light' : 'dark'} />
      <View style={styles.root}>
        {done && <View style={styles.root} accessibilityElementsHidden={opening}
          importantForAccessibility={opening ? 'no-hide-descendants' : 'auto'}>
      <Stack
        screenOptions={({ route, navigation }) => {
          const fallback = coldBackDestinations[route.name];
          return {
            headerShown: false,
            contentStyle: { backgroundColor: colors.canvas },
            ...(fallback && !navigation.canGoBack() && {
              headerLeft: () => (
                <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.replace(fallback)}
                  style={{ width: 48, height: 48, justifyContent: 'center' }}>
                  <Txt allowFontScaling={false} style={{ fontSize: 26, lineHeight: 32 }}>‹</Txt>
                </Pressable>
              ),
            }),
          };
        }}
      >
        <Stack.Screen name="(tabs)" />
        {/* Relay 31: old Explore links resolve to their destination; Reports and Progress open inside Account. */}
        <Stack.Screen name="explore" options={{ headerShown: false, animation: 'none' }} />
        <Stack.Screen name="help/[topic]" options={{ headerShown: false }} />
        <Stack.Screen name="care/[id]" options={{ headerShown: false }} />
        <Stack.Screen
          name="privacy"
          options={{
            headerShown: true,
            title: 'Privacy & consent',
            headerTitleStyle: { fontFamily: F.semibold },
            headerStyle: { backgroundColor: colors.surface },
            headerTintColor: colors.text,
          }}
        />
        <Stack.Screen
          name="profile"
          options={{
            headerShown: true,
            title: 'Profile',
            headerTitleStyle: { fontFamily: F.semibold },
            headerStyle: { backgroundColor: colors.surface },
            headerTintColor: colors.text,
          }}
        />
        <Stack.Screen
          name="reports/index"
          options={{
            headerShown: true,
            title: 'Reports',
            headerTitleStyle: { fontFamily: F.semibold },
            headerStyle: { backgroundColor: colors.surface },
            headerTintColor: colors.text,
          }}
        />
        <Stack.Screen
          name="progress"
          options={{
            headerShown: true,
            title: 'Progress and retests',
            headerTitleStyle: { fontFamily: F.semibold },
            headerStyle: { backgroundColor: colors.surface },
            headerTintColor: colors.text,
          }}
        />
        <Stack.Screen
          name="settings"
          options={{
            headerShown: true,
            title: 'Settings',
            headerTitleStyle: { fontFamily: F.semibold },
            headerStyle: { backgroundColor: colors.surface },
            headerTintColor: colors.text,
          }}
        />
        <Stack.Screen
          name="cart"
          options={{
            headerShown: true,
            title: 'Your cart',
            headerTitleStyle: { fontFamily: F.semibold },
            headerStyle: { backgroundColor: colors.surface },
            headerTintColor: colors.text,
          }}
        />
        <Stack.Screen
          name="checkout"
          options={{
            headerShown: true,
            title: 'Delivery and price',
            headerTitleStyle: { fontFamily: F.semibold },
            headerStyle: { backgroundColor: colors.surface },
            headerTintColor: colors.text,
          }}
        />
        <Stack.Screen
          name="sign-in"
          options={{
            headerShown: true,
            title: 'Sign in',
            headerTitleStyle: { fontFamily: F.semibold },
            headerStyle: { backgroundColor: colors.surface },
            headerTintColor: colors.text,
          }}
        />
        {/* Reviewer route; Screen draws its own safe-area header, Android Back returns. */}
        <Stack.Screen name="log-specimen" options={{ headerShown: false }} />
        {/* Relay 07 catalogue details; each Screen draws its own back row. */}
        <Stack.Screen name="catalog/test/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="catalog/product/[slug]" options={{ headerShown: false }} />
        <Stack.Screen name="journeys/[slug]" options={{ headerShown: false }} />
        <Stack.Screen name="journeys/soon/[kind]" options={{ headerShown: false }} />
        <Stack.Screen name="kit-finder" options={{ headerShown: false, animation: 'slide_from_bottom' }} />
        <Stack.Screen name="discover/[section]" options={{ headerShown: false }} />
        {/* Account → Kits & samples (Relay 12 Your tests). */}
        <Stack.Screen
          name="account-tests"
          options={{
            headerShown: true,
            title: 'Kits & samples',
            headerTitleStyle: { fontFamily: F.semibold },
            headerStyle: { backgroundColor: colors.surface },
            headerTintColor: colors.text,
          }}
        />
        {/* Relay 12 synthetic sample report; the screen draws its own back row and handles cold Back. */}
        <Stack.Screen name="catalog/sample/[id]" options={{ headerShown: false }} />
        {/* Relay 11 sandbox orders. */}
        <Stack.Screen
          name="orders/index"
          options={{
            headerShown: true,
            title: 'Orders & deliveries',
            headerTitleStyle: { fontFamily: F.semibold },
            headerStyle: { backgroundColor: colors.surface },
            headerTintColor: colors.text,
          }}
        />
        <Stack.Screen
          name="orders/[id]"
          options={{
            headerShown: true,
            title: 'Order details',
            headerTitleStyle: { fontFamily: F.semibold },
            headerStyle: { backgroundColor: colors.surface },
            headerTintColor: colors.text,
          }}
        />
        <Stack.Screen
          name="reports/[id]"
          options={{
            headerShown: true,
            title: 'Report',
            headerTitleStyle: { fontFamily: F.semibold },
            headerStyle: { backgroundColor: colors.surface },
            headerTintColor: colors.text,
          }}
        />
      </Stack>
      <ChatLauncher />
      <MenuDrawer />
      <SupportSheet />
        </View>}
        {opening && <LaunchSplash ready={done} still={motionOff} onFinish={finishOpening} />}
      </View>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppThemeProvider>
        <DailyProvider>
          <CatalogProvider>
            <CartProvider>
              <CareProvider>
                <ChromeProvider>
                  <TestIntroProvider><Navigation /></TestIntroProvider>
                </ChromeProvider>
              </CareProvider>
            </CartProvider>
          </CatalogProvider>
        </DailyProvider>
      </AppThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
