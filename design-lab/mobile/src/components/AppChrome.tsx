/**
 * Relay 31 · side drawer and support sheet, drawn once above every screen.
 *
 * Drawer (Menu, top right as on the website): your picture and name, then the
 * website's groups in the same order: Shop, Learn (with Chat with us), Your
 * account and Display. Close, the backdrop or Android Back returns to the same
 * tab and scroll position, and focus goes back to Menu.
 *
 * Support sheet (Chat with us): the website's panel treatment and logo motif —
 * dots turn +120° and arcs −120° once on open, the same turn reversed on close
 * (still under Pause motion or system reduced motion). **Chat on WhatsApp**
 * opens the one configured company number without sending any account or
 * report detail; **FAQs & Support** is always available and is the only route
 * when the number is unset or WhatsApp can't open.
 */
import { router, useSegments, type Href } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Linking, Modal, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { cartCount } from '@rb-lab/shared';
import { useCart } from '../data/CartProvider';
import { useDaily } from '../data/DailyProvider';
import { useProfile } from '../data/previewStores';
import { UserAvatar } from './avatar';
import { useChrome, whatsAppUrl } from '../navigation/chrome';
import { useAppTheme } from '../theme/ThemeProvider';
import { BrandIcon } from './BrandIcon';
import { Banner, Button, Logo, Txt } from './ui';
import type { ViewRef } from '../types/refs';

const SLIDE_MS = 200;
const TURN_MS = 900;

function CloseButton({ onPress, label = 'Close' }: { onPress: () => void; label?: string }) {
  const { colors } = useAppTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={4} testID="chrome-close"
      style={({ pressed }) => [c.close, pressed && { opacity: 0.7 }]}>
      <Svg width={18} height={18} viewBox="0 0 16 16" fill="none">
        <Path d="m4 4 8 8m0-8-8 8" stroke={colors.textSecondary} strokeWidth={1.75} strokeLinecap="round" />
      </Svg>
    </Pressable>
  );
}

function DrawerRow({ title, detail, onPress, testID }: { title: string; detail?: string; onPress: () => void; testID?: string }) {
  const { colors } = useAppTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={detail ? `${title}. ${detail}` : title} onPress={onPress} testID={testID}
      style={({ pressed }) => [c.row, { borderBottomColor: colors.border }, pressed && { opacity: 0.75 }]}>
      <View style={{ flex: 1, gap: 1 }}>
        <Txt variant="bodyStrong">{title}</Txt>
        {detail ? <Txt variant="caption" tone="muted" style={{ fontSize: 13, lineHeight: 18 }}>{detail}</Txt> : null}
      </View>
      <Txt variant="heading" tone="muted" accessible={false} importantForAccessibility="no">›</Txt>
    </Pressable>
  );
}

export function MenuDrawer() {
  const { drawer, closeDrawer, openSupport } = useChrome();
  const { colors, motionOff } = useAppTheme();
  const { session } = useDaily();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const panelW = Math.min(340, Math.round(width * 0.86));
  const x = useRef(new Animated.Value(panelW)).current;
  const [shown, setShown] = useState(false);
  const signedIn = session.status === 'signedIn';
  const profile = useProfile(signedIn ? session.userId : null);
  const { state: cartState } = useCart();
  const count = signedIn ? cartCount(cartState?.cart ?? null) : 0;

  useEffect(() => {
    if (drawer) {
      setShown(true);
      x.setValue(motionOff ? 0 : panelW);
      if (!motionOff) Animated.timing(x, { toValue: 0, duration: SLIDE_MS, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    } else if (shown) {
      if (motionOff) setShown(false);
      else Animated.timing(x, { toValue: panelW, duration: 160, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(() => setShown(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drawer]);

  const go = (href: Href) => {
    closeDrawer();
    router.push(href);
  };

  return (
    <Modal visible={shown} transparent animationType="none" onRequestClose={closeDrawer} statusBarTranslucent>
      <Pressable accessibilityLabel="Close menu" accessibilityRole="button" onPress={closeDrawer} style={[StyleSheet.absoluteFill, c.scrim]} />
      <Animated.View accessibilityViewIsModal
        style={[c.drawer, { width: panelW, backgroundColor: colors.surface, paddingTop: insets.top + 6, paddingBottom: insets.bottom + 12, transform: [{ translateX: x }] }]}>
        <View style={c.drawerHead}>
          <Logo height={24} />
          <CloseButton onPress={closeDrawer} label="Close menu" />
        </View>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 16 }}>
          {/* Same groups and order as the website menu (shared MENU_DESTINATIONS). */}
          {signedIn ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Your account" onPress={() => go('/account')}
              style={({ pressed }) => [c.who, { backgroundColor: colors.scene }, pressed && { opacity: 0.8 }]}>
              <UserAvatar size={44} />
              <View style={{ flex: 1 }}>
                <Txt variant="bodyStrong" numberOfLines={1}>{profile.fullName || 'Your account'}</Txt>
                <Txt variant="caption" tone="muted" numberOfLines={1}>{session.email}</Txt>
              </View>
            </Pressable>
          ) : null}
          <Txt variant="caption" tone="muted" style={c.groupTitle} accessibilityRole="header">Shop</Txt>
          <DrawerRow title="Our Solutions" onPress={() => go('/solutions')} testID="drawer-solutions" />
          <DrawerRow title="Wellness programs" onPress={() => go('/solutions')} />
          <DrawerRow title="Marketplace" onPress={() => go('/marketplace')} testID="drawer-marketplace" />
          <DrawerRow title={count ? `Cart (${count})` : 'Cart'} onPress={() => go('/cart')} testID="drawer-cart" />
          <Txt variant="caption" tone="muted" style={c.groupTitle} accessibilityRole="header">Learn</Txt>
          <DrawerRow title="How it works" onPress={() => go({ pathname: '/help/[topic]', params: { topic: 'how-it-works' } })} testID="drawer-how" />
          <DrawerRow title="About us" onPress={() => go({ pathname: '/help/[topic]', params: { topic: 'about' } })} />
          <DrawerRow title="Science" onPress={() => go({ pathname: '/help/[topic]', params: { topic: 'science' } })} />
          <DrawerRow title="FAQs & Support" onPress={() => go({ pathname: '/help/[topic]', params: { topic: 'support' } })} />
          <DrawerRow title="Chat with us" onPress={() => { closeDrawer(); setTimeout(() => openSupport(), motionOff ? 0 : 180); }} testID="drawer-chat" />
          <Txt variant="caption" tone="muted" style={c.groupTitle} accessibilityRole="header">Your account</Txt>
          {signedIn ? (
            <>
              <DrawerRow title="Dashboard" onPress={() => go('/account')} testID="drawer-dashboard" />
              <DrawerRow title="Your orders" onPress={() => go('/orders')} />
              <DrawerRow title="Progress" onPress={() => go('/progress')} />
              <DrawerRow title="Daily log" onPress={() => go('/log')} />
            </>
          ) : (
            <DrawerRow title="Sign in" onPress={() => go({ pathname: '/sign-in', params: { next: '/account' } })} testID="drawer-sign-in" />
          )}
          <Txt variant="caption" tone="muted" style={c.groupTitle} accessibilityRole="header">Display</Txt>
          <DrawerRow title="Theme and motion" onPress={() => go('/settings')} testID="drawer-settings" />
        </ScrollView>
      </Animated.View>
    </Modal>
  );
}

export function SupportSheet() {
  const { support, closeSupport } = useChrome();
  const { colors, theme, motionOff } = useAppTheme();
  const insets = useSafeAreaInsets();
  const turn = useRef(new Animated.Value(0)).current;
  const rise = useRef(new Animated.Value(0)).current;
  const [shown, setShown] = useState(false);
  const [waFailed, setWaFailed] = useState(false);
  const wa = whatsAppUrl();
  const mark = theme === 'dark' ? '#b87333' : '#94592a';

  useEffect(() => {
    if (support) {
      setShown(true);
      setWaFailed(false);
      turn.setValue(0);
      rise.setValue(motionOff ? 1 : 0);
      if (motionOff) return;
      Animated.parallel([
        Animated.timing(rise, { toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(turn, { toValue: 1, duration: TURN_MS, easing: Easing.bezier(0.45, 0, 0.25, 1), useNativeDriver: true }),
      ]).start();
    } else if (shown) {
      if (motionOff) { setShown(false); return; }
      // The same turn in reverse, then the sheet leaves.
      Animated.sequence([
        Animated.timing(turn, { toValue: 0, duration: TURN_MS, easing: Easing.bezier(0.45, 0, 0.25, 1), useNativeDriver: true }),
        Animated.timing(rise, { toValue: 0, duration: 160, easing: Easing.in(Easing.cubic), useNativeDriver: true }),
      ]).start(() => setShown(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [support]);

  const openWhatsApp = async () => {
    if (!wa) return;
    try {
      await Linking.openURL(wa);
    } catch {
      setWaFailed(true);
    }
  };

  return (
    <Modal visible={shown} transparent animationType="none" onRequestClose={closeSupport} statusBarTranslucent>
      <Pressable accessibilityLabel="Close support" accessibilityRole="button" onPress={closeSupport} style={[StyleSheet.absoluteFill, c.scrim]} />
      <Animated.View accessibilityViewIsModal testID="support-sheet"
        style={[c.sheet, { backgroundColor: colors.surface, borderColor: colors.border, paddingBottom: insets.bottom + 18,
          opacity: rise, transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }] }]}>
        <View style={c.sheetHead}>
          <BrandIcon name="master" color={mark} size={40} turn={turn} />
          <Txt variant="title" accessibilityRole="header" style={{ flex: 1, fontSize: 20, lineHeight: 26 }}>How can we help?</Txt>
          <CloseButton onPress={closeSupport} />
        </View>
        <Txt tone="secondary">Find answers about kits, sample collection, reports and orders, or get in touch with our team.</Txt>
        {wa ? (
          <Button label="Chat on WhatsApp" onPress={openWhatsApp} accessibilityHint="Opens WhatsApp. No account or report details are shared." />
        ) : null}
        {waFailed ? <Banner tone="warning" title="WhatsApp couldn’t open" body="Use FAQs & Support instead, or try again later." /> : null}
        <Button label="FAQs & Support" kind={wa ? 'secondary' : 'primary'}
          onPress={() => { closeSupport(); router.push({ pathname: '/help/[topic]', params: { topic: 'support' } }); }} />
      </Animated.View>
    </Modal>
  );
}

/**
 * Floating Chat with us button, as on the website: the official mark in a
 * round button at the bottom right of storefront and help screens, clear of
 * the tab bar. Hidden on account, cart, order, sign-in and kit-finder
 * screens, which have their own help (the website hides it on the same ones).
 */
const CHAT_HIDDEN = new Set(['account', 'log', 'profile', 'settings', 'privacy', 'orders', 'cart', 'checkout', 'sign-in', 'kit-finder', 'reports', 'progress', 'account-tests', 'account-test-preview', 'care']);

export function ChatLauncher() {
  const { colors, theme, motionOff } = useAppTheme();
  const { openSupport, support, drawer } = useChrome();
  const segments = useSegments() as string[];
  const insets = useSafeAreaInsets();
  const ref = useRef<ViewRef>(null);
  const pop = useRef(new Animated.Value(0)).current;
  const inTabs = segments[0] === '(tabs)';
  const page = (inTabs ? segments[1] : segments[0]) ?? 'index';
  const hidden = CHAT_HIDDEN.has(page) || support || drawer;
  useEffect(() => {
    if (hidden) { pop.setValue(0); return; }
    if (motionOff) { pop.setValue(1); return; }
    Animated.spring(pop, { toValue: 1, friction: 6, tension: 90, useNativeDriver: true }).start();
  }, [hidden, motionOff, pop]);
  if (hidden) return null;
  return (
    <Animated.View pointerEvents="box-none"
      style={[c.launcherWrap, { bottom: insets.bottom + (inTabs ? 76 : 18), opacity: pop, transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }] }]}>
      <Pressable ref={ref} accessibilityRole="button" accessibilityLabel="Chat with us" accessibilityState={{ expanded: support }}
        onPress={() => openSupport(ref)} testID="chat-launcher" hitSlop={4}
        style={({ pressed }) => [c.launcher, { backgroundColor: colors.surface, borderColor: colors.border }, pressed && { transform: [{ scale: 0.95 }] }]}>
        <BrandIcon name="master" color={theme === 'dark' ? '#b87333' : '#94592a'} size={30} />
      </Pressable>
    </Animated.View>
  );
}

const c = StyleSheet.create({
  scrim: { backgroundColor: 'rgba(15, 20, 24, 0.42)' },
  drawer: { position: 'absolute', top: 0, bottom: 0, right: 0, borderTopLeftRadius: 24, borderBottomLeftRadius: 24 },
  who: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, marginTop: 6 },
  drawerHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 18, paddingRight: 6, minHeight: 56 },
  groupTitle: { marginTop: 18, marginBottom: 2, fontSize: 13, textTransform: 'uppercase', letterSpacing: 0.6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, paddingVertical: 6, borderBottomWidth: StyleSheet.hairlineWidth },
  close: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  sheet: {
    position: 'absolute', left: 12, right: 12, bottom: 12, padding: 18, gap: 12, borderWidth: 1,
    borderTopLeftRadius: 24, borderTopRightRadius: 8, borderBottomLeftRadius: 24, borderBottomRightRadius: 24,
  },
  sheetHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  launcherWrap: { position: 'absolute', right: 16 },
  launcher: {
    width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', borderWidth: 1,
    shadowColor: '#000', shadowOpacity: 0.14, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 5,
  },
});
