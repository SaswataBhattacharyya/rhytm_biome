/**
 * Relay 31 · side drawer and support sheet, drawn once above every screen.
 *
 * Drawer (top-left Menu on the four root tabs): Profile and Settings (the same
 * routes as Account), Sign in for guests, and Help & information — Chat with
 * us, How it works, Science, Microbe glossary, About Rhythm Biome and FAQs &
 * Support. Close, the backdrop or Android Back returns to the same tab and
 * scroll position, and focus goes back to Menu.
 *
 * Support sheet (Chat with us): the website's panel treatment and logo motif —
 * dots turn +120° and arcs −120° once on open, the same turn reversed on close
 * (still under Pause motion or system reduced motion). **Chat on WhatsApp**
 * opens the one configured company number without sending any account or
 * report detail; **FAQs & Support** is always available and is the only route
 * when the number is unset or WhatsApp can't open.
 */
import { router, type Href } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Linking, Modal, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDaily } from '../data/DailyProvider';
import { useChrome, whatsAppUrl } from '../navigation/chrome';
import { useAppTheme } from '../theme/ThemeProvider';
import { BrandIcon } from './BrandIcon';
import { Banner, Button, Logo, Txt } from './ui';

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
  const x = useRef(new Animated.Value(-panelW)).current;
  const [shown, setShown] = useState(false);
  const signedIn = session.status === 'signedIn';

  useEffect(() => {
    if (drawer) {
      setShown(true);
      x.setValue(motionOff ? 0 : -panelW);
      if (!motionOff) Animated.timing(x, { toValue: 0, duration: SLIDE_MS, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    } else if (shown) {
      if (motionOff) setShown(false);
      else Animated.timing(x, { toValue: -panelW, duration: 160, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(() => setShown(false));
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
          {signedIn ? (
            <>
              <Txt variant="caption" tone="muted" style={c.groupTitle} accessibilityRole="header">Your account</Txt>
              <DrawerRow title="Profile" detail={session.email ?? undefined} onPress={() => go('/profile')} testID="drawer-profile" />
              <DrawerRow title="Settings" detail="Theme and motion" onPress={() => go('/settings')} testID="drawer-settings" />
            </>
          ) : (
            <>
              <Txt variant="caption" tone="muted" style={c.groupTitle} accessibilityRole="header">Your account</Txt>
              <DrawerRow title="Sign in" detail="Orders, kits, reports and check-ins" onPress={() => go({ pathname: '/sign-in', params: { next: '/account' } })} testID="drawer-sign-in" />
              <DrawerRow title="Settings" detail="Theme and motion" onPress={() => go('/settings')} testID="drawer-settings" />
            </>
          )}
          <Txt variant="caption" tone="muted" style={c.groupTitle} accessibilityRole="header">Help & information</Txt>
          <DrawerRow title="Chat with us" onPress={() => { closeDrawer(); setTimeout(() => openSupport(), motionOff ? 0 : 180); }} testID="drawer-chat" />
          <DrawerRow title="How it works" detail="Steps and video guides" onPress={() => go({ pathname: '/help/[topic]', params: { topic: 'how-it-works' } })} testID="drawer-how" />
          <DrawerRow title="Science" onPress={() => go({ pathname: '/help/[topic]', params: { topic: 'science' } })} />
          <DrawerRow title="Microbe glossary" onPress={() => go({ pathname: '/help/[topic]', params: { topic: 'microbes' } })} />
          <DrawerRow title="About Rhythm Biome" onPress={() => go({ pathname: '/help/[topic]', params: { topic: 'about' } })} />
          <DrawerRow title="FAQs & Support" onPress={() => go({ pathname: '/help/[topic]', params: { topic: 'support' } })} />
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

/** Small official-mark launcher for Our Solutions and Marketplace, clear of the tab bar. */
export function ChatLauncher() {
  const { colors, theme } = useAppTheme();
  const { openSupport, support } = useChrome();
  const ref = useRef<View>(null);
  return (
    <Pressable ref={ref} accessibilityRole="button" accessibilityLabel="Chat with us" accessibilityState={{ expanded: support }}
      onPress={() => openSupport(ref)} testID="chat-launcher"
      style={({ pressed }) => [c.launcher, { backgroundColor: colors.surface, borderColor: colors.border }, pressed && { transform: [{ scale: 0.97 }] }]}>
      <BrandIcon name="master" color={theme === 'dark' ? '#b87333' : '#94592a'} size={22} />
      <Txt variant="label" style={{ fontSize: 13, lineHeight: 18 }}>Chat</Txt>
    </Pressable>
  );
}

const c = StyleSheet.create({
  scrim: { backgroundColor: 'rgba(15, 20, 24, 0.42)' },
  drawer: { position: 'absolute', top: 0, bottom: 0, left: 0, borderTopRightRadius: 24, borderBottomRightRadius: 24 },
  drawerHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 18, paddingRight: 6, minHeight: 56 },
  groupTitle: { marginTop: 18, marginBottom: 2, fontSize: 13, textTransform: 'uppercase', letterSpacing: 0.6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, paddingVertical: 6, borderBottomWidth: StyleSheet.hairlineWidth },
  close: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  sheet: {
    position: 'absolute', left: 12, right: 12, bottom: 12, padding: 18, gap: 12, borderWidth: 1,
    borderTopLeftRadius: 24, borderTopRightRadius: 8, borderBottomLeftRadius: 24, borderBottomRightRadius: 24,
  },
  sheetHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  launcher: {
    position: 'absolute', right: 16, bottom: 14, flexDirection: 'row', alignItems: 'center', gap: 6,
    minHeight: 48, paddingLeft: 12, paddingRight: 14, borderRadius: 999, borderWidth: 1,
    shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 3,
  },
});
