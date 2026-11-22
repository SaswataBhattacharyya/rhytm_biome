/**
 * Explore (Relay 07): one section at a time — Tests, Products or Learn (the
 * full knowledge library) — chosen with a compact selector. Home links here
 * with ?section=learn | catalogue | tests | products. Details open as their
 * own screens; Android Back returns to the section you came from.
 * Relay 12: Tests and Products come first and Tests is the default, so the
 * guest shopping entries are the first thing in Explore.
 */
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { ProductsSection, TestsSection } from '../../src/components/catalog';
import { MeetMicrobes } from '../../src/components/knowledge';
import { Chip, Screen, Txt, s } from '../../src/components/ui';

const SECTIONS = [
  { id: 'tests', label: 'Tests' },
  { id: 'products', label: 'Products' },
  { id: 'learn', label: 'Learn' },
] as const;
type SectionId = (typeof SECTIONS)[number]['id'];

const fromParam = (v: string | undefined): SectionId | null =>
  v === 'catalogue' || v === 'tests' ? 'tests' : v === 'products' ? 'products' : v === 'learn' ? 'learn' : null;

export default function ExploreScreen() {
  const { section } = useLocalSearchParams<{ section?: string }>();
  const [sel, setSel] = useState<SectionId>(fromParam(section) ?? 'tests');
  useEffect(() => {
    const p = fromParam(section);
    if (p) setSel(p);
  }, [section]);
  return (
    <Screen>
      <Txt variant="display" accessibilityRole="header">
        Explore
      </Txt>
      <View style={s.row} accessibilityRole="radiogroup" accessibilityLabel="Explore section">
        {SECTIONS.map((x) => (
          <Chip key={x.id} label={x.label} selected={sel === x.id} onPress={() => setSel(x.id)} />
        ))}
      </View>
      {sel === 'learn' ? <MeetMicrobes /> : sel === 'tests' ? <TestsSection /> : <ProductsSection />}
    </Screen>
  );
}
