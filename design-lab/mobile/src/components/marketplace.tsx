/**
 * Relay 30 · shared native storefront and discovery panels.
 *
 * - `Marketplace` is the one storefront used by Home's Marketplace tab and by
 *   Explore → Marketplace: All / Kits / Products / Combos, as on the website's
 *   /marketplace. Kits show the website's box mockups, Products the packshots,
 *   and Combos are the journeys' kit + product sets (each option separately,
 *   a journey with several options lists each one), led by the
 *   journey's kit cover. Prices and checkout stay on the existing detail pages.
 * - `DiscoveryPanels` are the website's three "Find where to start" cards
 *   (line art on the left, title and description, family accent).
 */
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import {
  FAMILY_ACCENT, PERSONAS, WELLNESS_PROGRAMMES, buildStorefrontTests, formatINR, fromPrice, isPurchasable, spokenINR,
  type Media, type Product, type TestType,
} from '@rb-lab/shared';
import { useCatalog, useCatalogRead } from '../data/CatalogProvider';
import { isLegacyFixtureBundle, kitGalleryMedia, productGalleryMedia } from '../data/marketMedia';
import { useAppTheme } from '../theme/ThemeProvider';
import { MediaFallback, ProductsSection, ReadError, TestsSection, Thumb, mediaSource } from './catalog';
import { Chevron, journeyHref } from './FeaturedBanner';
import { Banner, Chip, Skeleton, Txt, mix, s as ui } from './ui';

export const MARKET_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'kits', label: 'Kits' },
  { id: 'products', label: 'Products' },
  { id: 'combos', label: 'Combos' },
] as const;
export type MarketFilter = (typeof MARKET_FILTERS)[number]['id'];

/** The storefront. `from` tells journey screens opened from a combo where Back returns. */
export function Marketplace({ initial = 'all', from = 'marketplace' }: { initial?: MarketFilter; from?: string }) {
  const [filter, setFilter] = useState<MarketFilter>(initial);
  return (
    <View style={{ gap: 12 }}>
      <View style={ui.row} accessibilityRole="radiogroup" accessibilityLabel="Shop filter">
        {MARKET_FILTERS.map((f) => (
          <Chip key={f.id} label={f.label} selected={filter === f.id} onPress={() => setFilter(f.id)} />
        ))}
      </View>
      {filter === 'all' || filter === 'kits' ? (
        <>
          {filter === 'all' ? <Txt variant="heading" accessibilityRole="header">Kits</Txt> : null}
          <TestsSection />
        </>
      ) : null}
      {filter === 'all' || filter === 'products' ? (
        <>
          {filter === 'all' ? <Txt variant="heading" accessibilityRole="header" style={{ marginTop: 6 }}>Products</Txt> : null}
          <ProductsSection marketplace />
        </>
      ) : null}
      {filter === 'all' || filter === 'combos' ? (
        <>
          {filter === 'all' ? <Txt variant="heading" accessibilityRole="header" style={{ marginTop: 6 }}>Combos</Txt> : null}
          <CombosSection from={from} />
        </>
      ) : null}
    </View>
  );
}

// ------------------------------------------------------------------ Relay 31 grid

type Tile = {
  key: string;
  kind: 'Kit' | 'Product' | 'Combo';
  title: string;
  price: string;
  spoken: string;
  media: Media[];
  accent?: string;
  href: Href;
};

/** One horizontal filter row (All · Kits · Products · Combos). */
export function MarketFilterRow({ value, onChange }: { value: MarketFilter; onChange: (f: MarketFilter) => void }) {
  const { colors } = useAppTheme();
  // Equal-width segments so all four always fit, even on small phones.
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Shop filter" testID="market-filters"
      style={{ flexDirection: 'row', gap: 4, padding: 4, borderRadius: 999, borderWidth: 1.5, borderColor: colors.border }}>
      {MARKET_FILTERS.map((f) => {
        const on = value === f.id;
        return (
          <Pressable key={f.id} accessibilityRole="radio" accessibilityState={{ checked: on, selected: on }} accessibilityLabel={f.label}
            onPress={() => onChange(f.id)}
            style={({ pressed }) => ({ flex: 1, minHeight: 42, borderRadius: 999, alignItems: 'center', justifyContent: 'center',
              backgroundColor: on ? colors.action : 'transparent', opacity: pressed ? 0.85 : 1 })}>
            <Txt variant="label" numberOfLines={1} adjustsFontSizeToFit tone={on ? 'onAction' : 'secondary'}>{f.label}</Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Square packshot frame: contain-fit with even padding on the item's tint. */
function Packshot({ media, label, accent, size }: { media: Media[]; label: string; accent?: string; size: number }) {
  const { colors } = useAppTheme();
  const [failed, setFailed] = useState<string>();
  const first = media.map((m) => ({ m, src: mediaSource(m.url) })).find((x) => x.src);
  const bg = accent ? mix(accent, colors.surface, 0.16) : colors.surfaceRaised;
  if (!first || failed === first.m.url) {
    return <View style={{ width: size, height: size, borderRadius: 16, overflow: 'hidden' }}><MediaFallback label={label} compact accent={accent} size={size} /></View>;
  }
  return (
    <View style={{ width: size, height: size, borderRadius: 16, backgroundColor: bg, padding: Math.round(size * 0.06), overflow: 'hidden' }}>
      <Image source={first.src!} style={{ width: '100%', height: '100%' }} resizeMode="contain" accessible={false}
        accessibilityIgnoresInvertColors onError={() => setFailed(first.m.url)} />
    </View>
  );
}

function GridTile({ tile, size }: { tile: Tile; size: number }) {
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={`${tile.kind}. ${tile.title}. ${tile.spoken}`}
      onPress={() => router.push(tile.href)} style={({ pressed }) => [{ width: size, gap: 6 }, pressed && m.pressed]}
      testID={`tile-${tile.key}`}>
      <Packshot media={tile.media} label={tile.title} accent={tile.accent} size={size} />
      <View style={{ gap: 1 }}>
        <Txt variant="caption" tone="muted" style={m.kind}>{tile.kind}</Txt>
        <Txt variant="bodyStrong" numberOfLines={2} style={m.name}>{tile.title}</Txt>
        <Txt variant="data" tone="secondary" style={m.price}>{tile.price}</Txt>
      </View>
    </Pressable>
  );
}

function useTiles(filter: MarketFilter, from: string) {
  const { previewTests } = useCatalog();
  const [tests, retryTests] = useCatalogRead((src) => src.listTests(), 'tests');
  const [products, retryProducts] = useCatalogRead((src) => src.listProducts(), 'products');
  const tiles: Tile[] = [];
  const loading = tests.s === 'loading' || products.s === 'loading';
  const error = tests.s === 'error' ? { what: 'kits', message: tests.message, retry: retryTests }
    : products.s === 'error' ? { what: 'products', message: products.message, retry: retryProducts } : null;
  if ((filter === 'all' || filter === 'kits') && tests.s === 'ok') {
    for (const e of buildStorefrontTests(tests.data, { preview: previewTests })) {
      const ok = isPurchasable(e) && e.price_paise !== null;
      tiles.push({
        key: `kit-${e.id}`, kind: 'Kit', title: e.title,
        price: ok ? formatINR(e.price_paise!) : e.previewOnly ? 'Not on sale yet' : 'Unavailable',
        spoken: ok ? spokenINR(e.price_paise!) : e.previewOnly ? 'Preview only' : 'Unavailable',
        media: e.test ? kitGalleryMedia(e.title, e.media) : e.media, accent: e.family ? FAMILY_ACCENT[e.family] : undefined,
        href: { pathname: '/catalog/test/[id]', params: { id: e.id } },
      });
    }
  }
  if ((filter === 'all' || filter === 'products') && products.s === 'ok') {
    for (const p of products.data.filter((x) => fromPrice(x) !== null && !isLegacyFixtureBundle(x))) {
      const fp = fromPrice(p)!;
      tiles.push({
        key: `product-${p.slug}`, kind: 'Product', title: p.title,
        price: `${fp.several ? 'From ' : ''}${formatINR(fp.paise)}`, spoken: `${fp.several ? 'From ' : ''}${spokenINR(fp.paise)}`,
        media: productGalleryMedia(p), href: { pathname: '/catalog/product/[slug]', params: { slug: p.slug } },
      });
    }
  }
  if ((filter === 'all' || filter === 'combos') && tests.s === 'ok' && products.s === 'ok') {
    for (const c of buildCombos(tests.data, products.data)) {
      const n = c.products.length;
      tiles.push({
        key: `combo-${c.key}`, kind: 'Combo', title: c.title,
        price: `Kit + ${n} ${n === 1 ? 'product' : 'products'}`, spoken: `${c.kit.title} with ${c.products.map((p) => p.title).join(', ')}`,
        media: [...kitGalleryMedia(c.kit.title, c.kit.media, c.slug).slice(0, 1), ...c.products.flatMap(productGalleryMedia)],
        href: journeyHref(c.slug, c.option, from),
      });
    }
  }
  return { tiles, loading, error };
}

/**
 * Relay 31 Marketplace: website packaging images in consistent square frames,
 * two columns at ordinary phone widths and one when narrow or with large
 * text. Name and price sit in the same place on every tile.
 */
export function MarketplaceGrid({ filter, from = 'marketplace' }: { filter: MarketFilter; from?: string }) {
  const { width, fontScale } = useWindowDimensions();
  const columns = width < 360 || fontScale >= 1.25 ? 1 : 2;
  const gap = 14;
  const size = columns === 1 ? Math.min(width - 32, 320) : Math.floor((width - 32 - gap) / 2);
  const { tiles, loading, error } = useTiles(filter, from);
  return (
    <View style={{ gap: 12 }}>
      {error ? <ReadError message={error.message} onRetry={error.retry} what={error.what} /> : null}
      {loading && !tiles.length ? (
        <View style={{ flexDirection: 'row', gap }}>
          {Array.from({ length: columns }, (_, i) => <View key={i} style={{ width: size, gap: 6 }}><Skeleton height={size} /><Skeleton height={16} width="70%" /></View>)}
        </View>
      ) : null}
      {!loading && !error && !tiles.length ? <Banner title="Nothing here yet" body="No items are available in this section right now." /> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: gap, rowGap: 18, justifyContent: columns === 1 ? 'center' : 'flex-start' }}>
        {tiles.map((t) => <GridTile key={t.key} tile={t} size={size} />)}
      </View>
    </View>
  );
}

/** Home · Popular kits: a short sideways row of purchasable kits ending in “See all in Shop”. */
export function PopularKitsRow({ limit = 6 }: { limit?: number }) {
  const { colors } = useAppTheme();
  const { tiles, loading, error } = useTiles('kits', 'home');
  const size = 136;
  const shown = tiles.filter((t) => t.price !== 'Unavailable').slice(0, limit);
  if (error) return <ReadError message={error.message} onRetry={error.retry} what={error.what} />;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }}
      contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }} testID="popular-kits">
      {loading && !shown.length
        ? Array.from({ length: 3 }, (_, i) => <View key={i} style={{ width: size, gap: 6 }}><Skeleton height={size} /><Skeleton height={14} width="70%" /></View>)
        : shown.map((t) => <GridTile key={t.key} tile={t} size={size} />)}
      {!loading ? (
        <Pressable accessibilityRole="link" accessibilityLabel="See all kits in Shop"
          onPress={() => router.navigate({ pathname: '/marketplace', params: { filter: 'kits' } })}
          style={({ pressed }) => [{ width: size, height: size, borderRadius: 16, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', gap: 6 }, pressed && m.pressed]}
          testID="popular-see-all">
          <Txt variant="bodyStrong">See all in Shop</Txt>
          <Chevron dir="right" color={colors.text} size={16} />
        </Pressable>
      ) : null}
    </ScrollView>
  );
}

function buildCombos(tests: readonly TestType[], products: readonly Product[]) {
  return [...PERSONAS, ...WELLNESS_PROGRAMMES].flatMap((journey) =>
    journey.options.flatMap((option) => {
      const items = resolveItems(option, tests, products);
      if (!items.kit || items.kit.kit_available === false || items.products.length !== option.productSlugs.length ||
        items.products.some((p) => fromPrice(p) === null)) return [];
      return [{
        key: `${journey.slug}-${option.key}`,
        slug: journey.slug,
        option: journey.options.length > 1 ? option.key : undefined,
        title: option.label ? `${journey.title} · ${option.label}` : journey.title,
        kit: items.kit,
        products: items.products,
      }];
    }),
  );
}

const resolveItems = (option: { kit: string; productSlugs: readonly string[] }, tests: readonly TestType[], products: readonly Product[]) => {
  const kits = tests.filter(({ title }) => title.toLowerCase() === option.kit.toLowerCase());
  return { kit: kits.length === 1 ? kits[0] : null, products: option.productSlugs.flatMap((slug) => products.filter((p) => p.slug === slug)) };
};

/** Website MarketplaceCombos: every journey option whose kit and products are all on sale. */
function CombosSection({ from }: { from: string }) {
  const { colors } = useAppTheme();
  const [tests] = useCatalogRead((src) => src.listTests(), 'tests');
  const [products] = useCatalogRead((src) => src.listProducts(), 'products');
  if (tests.s !== 'ok' || products.s !== 'ok') {
    return tests.s === 'error' || products.s === 'error'
      ? <Banner title="Combos unavailable" body="Kits or products couldn’t load. Try Kits or Products again." />
      : <Txt tone="muted">Loading combos…</Txt>;
  }
  const combos = [...PERSONAS, ...WELLNESS_PROGRAMMES].flatMap((journey) =>
    journey.options.flatMap((option) => {
      const items = resolveItems(option, tests.data, products.data);
      if (!items.kit || items.kit.kit_available === false || items.products.length !== option.productSlugs.length ||
        items.products.some((p) => fromPrice(p) === null)) return [];
      return [{
        key: `${journey.slug}-${option.key}`,
        slug: journey.slug,
        option: journey.options.length > 1 ? option.key : undefined,
        title: option.label ? `${journey.title} · ${option.label}` : journey.title,
        kit: items.kit,
        products: items.products,
      }];
    }),
  );
  if (!combos.length) return <Banner title="No combos right now" body="No combos are available right now." />;
  return (
    <View style={{ gap: 10 }}>
      <Txt tone="muted">A journey’s kit with its products. Each item opens its own page with Add to cart.</Txt>
      {combos.map((c) => {
        const sub = [c.kit.title, ...c.products.map((p) => p.title)].join(' + ');
        return (
          <Pressable
            key={c.key}
            accessibilityRole="link"
            accessibilityLabel={`${c.title} combo. ${sub}`}
            accessibilityHint="Opens the combo"
            onPress={() => router.push(journeyHref(c.slug, c.option, from))}
            style={({ pressed }) => [m.row, { backgroundColor: colors.surface, borderColor: colors.border }, pressed && m.pressed]}
            testID={`combo-${c.key}`}
          >
            <Thumb media={[...kitGalleryMedia(c.kit.title, c.kit.media, c.slug).slice(0, 1), ...c.products.flatMap(productGalleryMedia)]} label={c.title} size={88} />
            <View style={{ flex: 1, gap: 4 }}>
              <Txt variant="bodyStrong">{c.title}</Txt>
              <Txt variant="caption" tone="muted">{sub}</Txt>
            </View>
            <Chevron dir="right" color={colors.textSecondary} />
          </Pressable>
        );
      })}
    </View>
  );
}

// ------------------------------------------------------------------ discovery panels

type PanelKind = 'persona' | 'wellness' | 'products';

export const DISCOVERY_PANELS: { kind: PanelKind; section: 'personas' | 'wellness' | 'marketplace'; title: string; description: string; accent: string }[] = [
  { kind: 'persona', section: 'personas', title: 'Choose your persona', description: 'Find a journey that fits your health concerns and lifestyle.', accent: FAMILY_ACCENT.vaginal },
  { kind: 'wellness', section: 'wellness', title: 'Wellness programs', description: 'Explore gut, vaginal and skin testing with options for follow-up.', accent: FAMILY_ACCENT.skin },
  { kind: 'products', section: 'marketplace', title: 'Shop', description: 'Kits, products and combos.', accent: FAMILY_ACCENT.gut },
];

/** The website's PanelArt drawings (72 × 72 line art, accent fills). */
function PanelArt({ kind, accent }: { kind: PanelKind; accent: string }) {
  const { colors } = useAppTheme();
  const line = { stroke: colors.textSecondary, strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <Svg width={64} height={64} viewBox="0 0 72 72" accessible={false}>
      {kind === 'persona' ? (
        <>
          <Circle cx={23} cy={25} r={9} {...line} />
          <Path d="M7 56c0-12 6-20 16-20s16 8 16 20zM38 33h4c7 0 5-15 14-15M42 33h14M42 33c7 0 5 15 14 15" {...line} />
          <G fill={accent} stroke={colors.textSecondary} strokeWidth={2}>
            <Circle cx={61} cy={18} r={5} />
            <Circle cx={61} cy={33} r={5} />
            <Circle cx={61} cy={48} r={5} />
          </G>
        </>
      ) : kind === 'wellness' ? (
        <>
          <Path d="M8 57h56M14 46c12 0 12-9 24-9 10 0 15-5 15-16" {...line} />
          <G fill={accent} stroke={colors.textSecondary} strokeWidth={2} strokeLinejoin="round">
            <Circle cx={14} cy={46} r={5} />
            <Circle cx={32} cy={38} r={5} />
            <Circle cx={49} cy={32} r={5} />
            <Path d="M53 22c-8 1-12-4-13-10 7 0 12 4 13 10Zm0 0c1-9 6-13 13-13-1 7-5 13-13 13Z" />
          </G>
        </>
      ) : (
        <>
          <Path d="M44 27h21l-4 23h-4M45 32h19" {...line} />
          <Rect x={8} y={25} width={29} height={32} rx={6} {...line} />
          <Path d="M13 25v-7h19v7" {...line} />
          <Rect x={14} y={33} width={17} height={11} rx={2} fill={accent} stroke={colors.textSecondary} strokeWidth={2} />
          <Rect x={31} y={49} width={26} height={14} rx={4} fill={colors.surface} stroke={colors.textSecondary} strokeWidth={2} />
          <Path d="M35 49v-4h18v4m-16 6h14" {...line} />
        </>
      )}
    </Svg>
  );
}

/** Three website-style cards. `hrefFor` decides where each opens (Explore pushes its section screens). */
export function DiscoveryPanels({ hrefFor, onMarketplace }: { hrefFor: (section: string) => Href; onMarketplace?: () => void }) {
  const { colors } = useAppTheme();
  return (
    <View style={{ gap: 14 }}>
      {DISCOVERY_PANELS.map((p) => (
        <Pressable
          key={p.section}
          accessibilityRole="link"
          accessibilityLabel={`${p.title}. ${p.description}`}
          onPress={() => (p.section === 'marketplace' && onMarketplace ? onMarketplace() : router.push(hrefFor(p.section)))}
          style={({ pressed }) => [m.panel, { backgroundColor: colors.surface, borderColor: colors.border }, pressed && m.pressed]}
          testID={`panel-${p.section}`}
        >
          <PanelArt kind={p.kind} accent={p.accent} />
          <View style={{ flex: 1, gap: 4 }}>
            <Txt variant="heading">{p.title}</Txt>
            <Txt variant="caption" tone="muted">{p.description}</Txt>
          </View>
          <Chevron dir="right" color={colors.textSecondary} />
        </Pressable>
      ))}
    </View>
  );
}

const m = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 112, padding: 12, borderRadius: 18, borderWidth: 1 },
  panel: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 112, paddingVertical: 18, paddingHorizontal: 18, borderRadius: 24, borderWidth: 1.5 },
  pressed: { opacity: 0.85 },
  kind: { fontSize: 12, lineHeight: 16 },
  name: { fontSize: 15, lineHeight: 20 },
  price: { fontSize: 13, lineHeight: 18 },
});
