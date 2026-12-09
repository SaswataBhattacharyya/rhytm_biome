/**
 * Marketplace tab (Relay 31). The standalone catalogue: one All/Kits/Products/
 * Combos filter row and square packshots from the website. The chosen filter
 * lives in the route (`?filter=`), so old links (`/explore?section=kits`,
 * `/discover/marketplace?filter=combos`) land on it, and the tab keeps its
 * filter and scroll position while a detail screen is open on top.
 */
import { router, useLocalSearchParams } from 'expo-router';
import { ChatLauncher } from '../../src/components/AppChrome';
import { MARKET_FILTERS, MarketFilterRow, MarketplaceGrid, type MarketFilter } from '../../src/components/marketplace';
import { Screen, Txt } from '../../src/components/ui';

const isFilter = (v: unknown): v is MarketFilter => MARKET_FILTERS.some((f) => f.id === v);

export default function MarketplaceScreen() {
  const { filter: param } = useLocalSearchParams<{ filter?: string }>();
  const filter: MarketFilter = isFilter(param) ? param : 'all';
  return (
    <Screen menu overlay={<ChatLauncher />} contentStyle={{ gap: 12 }}>
      <Txt variant="display" accessibilityRole="header" style={{ fontSize: 24, lineHeight: 30 }}>Marketplace</Txt>
      <MarketFilterRow value={filter} onChange={(f) => router.setParams({ filter: f })} />
      <MarketplaceGrid filter={filter} />
    </Screen>
  );
}
