/**
 * Relay 29 · Baby and Pet Coming soon screens (website /journeys/babies and
 * /journeys/pets): the approved report artwork, the Rhythm Biome logo, a
 * Coming soon label and a return to the Coming soon list. No catalogue
 * entry, cart or checkout path.
 */
import { router, useLocalSearchParams } from 'expo-router';
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SoonBadge } from '../../../src/components/journeys';
import { Banner, Button, Logo, Screen, Txt } from '../../../src/components/ui';
import { COMING_SOON } from '../../../src/data/featured';
import { useAppTheme } from '../../../src/theme/ThemeProvider';

export default function ComingSoonScreen() {
  const { kind } = useLocalSearchParams<{ kind: string }>();
  const { colors } = useAppTheme();
  const { width } = useWindowDimensions();
  const card = COMING_SOON.find((c) => c.key === kind && c.report);
  const back = () => (router.canGoBack() ? router.back() : router.replace({ pathname: '/explore', params: { section: 'personas' } }));
  if (!card) {
    return (
      <Screen header={false}>
        <Banner title="This page isn’t available" body="Browse Explore for current solutions." />
        <Button label="Back to Explore" kind="secondary" onPress={back} />
      </Screen>
    );
  }
  return (
    <Screen header={false}>
      <View style={{ gap: 10, alignItems: 'flex-start', marginTop: 8 }}>
        <Logo height={30} />
        <SoonBadge />
        <Txt variant="display" accessibilityRole="header">{card.title}</Txt>
        <Txt tone="secondary">{card.caption}</Txt>
      </View>
      <View style={[st.art, { height: Math.round((width - 32) * 0.9), backgroundColor: colors.surfaceRaised }]}>
        <Image source={card.image} accessibilityLabel={card.alt} resizeMode="cover" style={[st.fill, st.cover]} />
      </View>
      <Button label="Back to Coming soon" kind="secondary" onPress={back} />
    </Screen>
  );
}

const st = StyleSheet.create({
  fill: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  art: { overflow: 'hidden', borderTopLeftRadius: 30, borderTopRightRadius: 10, borderBottomRightRadius: 30, borderBottomLeftRadius: 10 },
  cover: { transform: [{ scale: 1.12 }], left: '6%' },
});
