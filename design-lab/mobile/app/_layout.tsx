import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { router, Stack, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { BackHandler, Pressable } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Txt } from '../src/components/ui';
import { CartProvider } from '../src/data/CartProvider';
import { CatalogProvider } from '../src/data/CatalogProvider';
import { DailyProvider } from '../src/data/DailyProvider';
import { coldBackDestinations } from '../src/navigation/back';
import { AppThemeProvider, F, useAppTheme } from '../src/theme/ThemeProvider';

SplashScreen.preventAutoHideAsync().catch(() => {});

function Navigation() {
  const { theme, colors, ready } = useAppTheme();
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
    if (done) SplashScreen.hideAsync().catch(() => {});
  }, [done]);

  useEffect(() => {
    const fallback = coldBackDestinations[routeName];
    if (!fallback) return;
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      if (router.canGoBack()) return false;
      router.replace(fallback);
      return true;
    });
    return () => listener.remove();
  }, [routeName]);

  if (!done) return null;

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
      <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={({ route, navigation }) => {
          const fallback = coldBackDestinations[route.name];
          return {
            headerShown: false,
            contentStyle: { backgroundColor: colors.canvas },
            ...(fallback && !navigation.canGoBack() && {
              headerLeft: () => (
                <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.replace(fallback)}
                  style={{ minWidth: 48, minHeight: 48, justifyContent: 'center' }}>
                  <Txt variant="bodyStrong">‹ Back</Txt>
                </Pressable>
              ),
            }),
          };
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="settings"
          options={{
            headerShown: true,
            title: 'Profile and display',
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
        {/* Relay 12 Account (Dashboard) and its unconnected Your tests section. */}
        <Stack.Screen
          name="account"
          options={{
            headerShown: true,
            title: 'Account',
            headerTitleStyle: { fontFamily: F.semibold },
            headerStyle: { backgroundColor: colors.surface },
            headerTintColor: colors.text,
          }}
        />
        <Stack.Screen
          name="account-tests"
          options={{
            headerShown: true,
            title: 'Your tests',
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
            title: 'Your orders',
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
              <Navigation />
            </CartProvider>
          </CatalogProvider>
        </DailyProvider>
      </AppThemeProvider>
    </SafeAreaProvider>
  );
}
