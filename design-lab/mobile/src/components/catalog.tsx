/**
 * Android catalogue UI (Relay 07): compact Tests / Products rows for Explore,
 * a manual product gallery, the brand media fallback, the variant picker and
 * the shared preview/purchase copy. Detail screens live in
 * app/catalog/test/[id].tsx and app/catalog/product/[slug].tsx.
 */
import { router } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View, type ImageSourcePropType, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { MicrobeLoading } from './MicrobeLoading';
import Svg, { Circle, Path } from 'react-native-svg';
import {
  FAMILY_ACCENT,
  FAMILY_LABEL,
  PREVIEW_LABEL,
  PREVIEW_MEDIA_SCHEME,
  buildStorefrontTests,
  formatINR,
  fromPrice,
  isPurchasable,
  skuLabel,
  spokenINR,
  type FeatureKind,
  type Media,
  type Sku,
  type StorefrontTest,
  type TestFeature,
} from '@rb-lab/shared';
import { useCatalog, useCatalogRead } from '../data/CatalogProvider';
import { BUNDLED_MEDIA, isLegacyFixtureBundle, kitGalleryMedia, productGalleryMedia } from '../data/marketMedia';
import { useAppTheme } from '../theme/ThemeProvider';
import { Banner, Button, Logo, Skeleton, Txt } from './ui';
import type { ScrollViewRef } from '../types/refs';

// ------------------------------------------------------------------ media

const PREVIEW_ASSETS: Record<string, ImageSourcePropType> = {
  'pouch-1': require('../../assets/catalog-preview/pouch-1.png'),
  'pouch-2': require('../../assets/catalog-preview/pouch-2.png'),
  'pouch-3': require('../../assets/catalog-preview/pouch-3.png'),
  'single-1': require('../../assets/catalog-preview/single-1.png'),
  // Relay 09: original synthetic kit illustration (ASSETS.md).
  'kit-gut': require('../../assets/catalog-preview/kit-gut.png'),
};

/**
 * Preview scheme → bundled original asset; the website's kit/product gallery
 * paths → bundled copies (Relay 30); http(s) passes through; else null (fallback).
 */
export function mediaSource(url: string): ImageSourcePropType | null {
  if (url.startsWith(PREVIEW_MEDIA_SCHEME)) return PREVIEW_ASSETS[url.slice(PREVIEW_MEDIA_SCHEME.length)] ?? null;
  if (BUNDLED_MEDIA[url]) return BUNDLED_MEDIA[url];
  if (/^https?:\/\//.test(url)) return { uri: url };
  return null;
}

export function MediaFallback({ label, compact, accent, size = 56 }: { label: string; compact?: boolean; accent?: string; size?: number }) {
  const { colors } = useAppTheme();
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${label} — no image yet`}
      style={{
        aspectRatio: compact ? 1 : 4 / 3,
        width: compact ? size : '100%',
        borderRadius: compact ? 12 : 18,
        backgroundColor: accent ? `${accent}38` : colors.surface,
        borderWidth: 1,
        borderColor: accent ?? colors.border,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      {compact ? <Txt variant="caption" tone="muted">RB</Txt> : <Logo height={26} />}
    </View>
  );
}

/** Square card image (Relay 30: 88 dp on Marketplace cards, as the website's media slot leads each card). */
export function Thumb({ media, label, accent, size = 56 }: { media: Media[]; label: string; accent?: string; size?: number }) {
  const { colors } = useAppTheme();
  const [failedUrl, setFailedUrl] = useState<string>();
  const first = media.map((m) => ({ m, src: mediaSource(m.url) })).find((x) => x.src);
  if (!first || failedUrl === first.m.url) return <MediaFallback label={label} compact accent={accent} size={size} />;
  return (
    <Image
      source={first.src!}
      accessibilityIgnoresInvertColors
      style={{ width: size, height: size, borderRadius: 14, backgroundColor: colors.surfaceRaised }}
      accessible={false}
      onError={() => setFailedUrl(first.m.url)}
    />
  );
}

/**
 * Kit detail image (Relay 09): first usable `TestType.media` entry at 4:3 in a
 * reserved box, the branded fallback when missing or when loading fails, and
 * a visible label on synthetic preview illustrations.
 */
export function KitImage({ media, title, accent }: { media: Media[] | undefined; title: string; accent?: string }) {
  const { colors } = useAppTheme();
  const [failedUrl, setFailedUrl] = useState<string>();
  const first = (media ?? []).map((m) => ({ m, src: mediaSource(m.url) })).find((x) => x.src);
  if (!first || failedUrl === first.m.url) return <MediaFallback label={title} accent={accent} />;
  const synthetic = first.m.url.startsWith(PREVIEW_MEDIA_SCHEME);
  return (
    <View style={[mediaStyles.frame, { backgroundColor: colors.surface }]}>
      <Image
        source={first.src!}
        accessible
        accessibilityLabel={first.m.alt_text}
        style={mediaStyles.image}
        resizeMode="contain"
        onError={() => setFailedUrl(first.m.url)}
      />
      {synthetic ? (
        <View
          style={{
            position: 'absolute',
            left: 10,
            bottom: 10,
            borderWidth: 1,
            borderStyle: 'dashed',
            borderColor: colors.textMuted,
            backgroundColor: colors.canvas,
            borderRadius: 999,
            paddingHorizontal: 10,
            paddingVertical: 3,
          }}
        >
          <Txt variant="caption">Synthetic illustration · not the final kit</Txt>
        </View>
      ) : null}
    </View>
  );
}

/** Manual gallery: swipe (paging), previous/next buttons, numbered thumbnails. No autoplay. */
export function ProductGallery({ media, title }: { media: Media[]; title: string }) {
  const { colors, reducedMotion } = useAppTheme();
  const items = media.map((m) => ({ m, src: mediaSource(m.url) })).filter((x) => x.src);
  const [w, setW] = useState(0);
  const [idx, setIdx] = useState(0);
  const [failedSingleUrl, setFailedSingleUrl] = useState<string>();
  const ref = useRef<ScrollViewRef>(null);
  const n = items.length;

  if (!n) return <MediaFallback label={title} />;
  if (n === 1) {
    const [{ m, src }] = items;
    if (failedSingleUrl === m.url) return <MediaFallback label={title} />;
    return (
      <View style={mediaStyles.frame}>
        <Image
          source={src!}
          accessible
          accessibilityLabel={m.alt_text}
          style={mediaStyles.image}
          resizeMode="cover"
          onError={() => setFailedSingleUrl(m.url)}
        />
      </View>
    );
  }
  const go = (i: number) => {
    const next = ((i % n) + n) % n;
    setIdx(next);
    ref.current?.scrollTo({ x: next * w, animated: !reducedMotion });
  };
  const onEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (w) setIdx(Math.round(e.nativeEvent.contentOffset.x / w));
  };
  return (
    <View style={{ gap: 8 }} accessibilityLabel={`${title} images`}>
      <View onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)} style={{ borderRadius: 18, overflow: 'hidden' }}>
        <ScrollView ref={ref} horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={onEnd}>
          {items.map(({ m, src }, i) => (
            <Image
              key={m.id}
              source={src!}
              accessible={i === idx}
              importantForAccessibility={i === idx ? 'yes' : 'no-hide-descendants'}
              accessibilityLabel={m.alt_text}
              style={{ width: w || 1, height: w * 3 / 4 }}
              resizeMode="cover"
            />
          ))}
        </ScrollView>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Button label="Previous image" kind="secondary" onPress={() => go(idx - 1)} style={{ flex: 1 }} />
        <Txt variant="caption" tone="muted" accessibilityLiveRegion="polite" style={{ minWidth: 64, textAlign: 'center' }}>
          {idx + 1} of {n}
        </Txt>
        <Button label="Next image" kind="secondary" onPress={() => go(idx + 1)} style={{ flex: 1 }} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {items.map(({ m, src }, i) => (
          <Pressable
            key={m.id}
            accessibilityRole="button"
            accessibilityLabel={`Show image ${i + 1} of ${n}`}
            accessibilityState={{ selected: i === idx }}
            onPress={() => go(i)}
            hitSlop={4}
            style={{ borderRadius: 10, borderWidth: 2, borderColor: i === idx ? colors.textSecondary : 'transparent', overflow: 'hidden' }}
          >
            <Image source={src!} style={{ width: 64, height: 48 }} accessible={false} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const mediaStyles = StyleSheet.create({
  frame: { width: '100%', aspectRatio: 4 / 3, borderRadius: 18, overflow: 'hidden' },
  image: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
});

// ------------------------------------------------------------------ copy

export function PreviewLabel() {
  const { colors } = useAppTheme();
  const { source } = useCatalog();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      <View style={{ borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.textMuted, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 }}>
        <Txt variant="caption" tone="muted">
          {PREVIEW_LABEL}
        </Txt>
      </View>
      {source.mode === 'connected' ? (
        <View style={{ borderWidth: 1.5, borderColor: colors.textMuted, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 }}>
          <Txt variant="caption" tone="muted">
            Connected catalogue ({source.label})
          </Txt>
        </View>
      ) : null}
    </View>
  );
}

/** The pilot note was developer wording; checkout itself now says when it is in test mode. */
export function PurchaseNote() {
  return null;
}

export function ReadError({ message, onRetry, what }: { message: string; onRetry: () => void; what: string }) {
  return (
    <Banner tone="danger" title={`Couldn’t load ${what}`} body={message}>
      <Button label="Try again" kind="secondary" onPress={onRetry} style={{ marginTop: 8 }} />
    </Banner>
  );
}

/** Relay 31: details open from Marketplace (or a solution); a cold link falls back to that Marketplace filter. */
export function BackRow({ label }: { label: 'Tests' | 'Products' }) {
  const filter = label === 'Tests' ? 'kits' : 'products';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Back"
      onPress={() => (router.canGoBack() ? router.back() : router.replace({ pathname: '/marketplace', params: { filter } }))}
      hitSlop={8}
      style={{ minHeight: 48, justifyContent: 'center', alignSelf: 'flex-start' }}
    >
      <Txt variant="bodyStrong" tone="secondary">
        ‹ Back
      </Txt>
    </Pressable>
  );
}

// ------------------------------------------------------------------ rows

function CatalogRow({
  title,
  detail,
  price,
  priceLabel,
  leading,
  onPress,
}: {
  title: string;
  detail: string;
  price: string;
  priceLabel: string;
  leading?: ReactNode;
  onPress: () => void;
}) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${detail}. ${priceLabel}`}
      accessibilityHint="Opens details"
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        minHeight: 64,
        paddingVertical: 10,
        paddingHorizontal: 14,
        borderRadius: 18,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
        opacity: pressed ? 0.85 : 1,
      })}
    >
      {leading}
      <View style={{ flex: 1, gap: 2 }}>
        <Txt variant="bodyStrong">{title}</Txt>
        <Txt variant="caption" tone="muted">
          {detail}
        </Txt>
      </View>
      <Txt variant="data" accessible={false}>
        {price}
      </Txt>
      <Txt variant="heading" tone="muted" accessible={false} importantForAccessibility="no">
        ›
      </Txt>
    </Pressable>
  );
}

function ListLoading({ label }: { label: string }) {
  return (
    <View style={{ gap: 10 }}>
      <MicrobeLoading>{label}</MicrobeLoading>
      <Skeleton height={64} />
      <Skeleton height={64} />
    </View>
  );
}

// ------------------------------------------------------------------ tests (Relay 12)

/** Original line icons, always shown with their text label. */
function FeatureIcon({ kind, color }: { kind: FeatureKind; color: string }) {
  const p = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: color, strokeWidth: 1.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  switch (kind) {
    case 'specimen':
      return (
        <Svg {...p}>
          <Path d="M9 3h6 M10 3v12a2 2 0 0 0 4 0V3 M10 10h4" />
        </Svg>
      );
    case 'home':
      return (
        <Svg {...p}>
          <Path d="M4 11 12 4l8 7 M6 10v9h12v-9 M10 19v-5h4v5" />
        </Svg>
      );
    case 'kit':
      return (
        <Svg {...p}>
          <Path d="M4 8 12 4l8 4v9l-8 4-8-4Z M4 8l8 4 8-4 M12 12v9" />
        </Svg>
      );
    case 'report':
      return (
        <Svg {...p}>
          <Path d="M7 3h7l4 4v14H7Z M14 3v4h4 M10 16v-3 M13 16v-5 M16 16v-2" />
        </Svg>
      );
    case 'choice':
      return (
        <Svg {...p}>
          <Circle cx={8} cy={12} r={3.5} />
          <Circle cx={16} cy={12} r={3.5} />
        </Svg>
      );
  }
}

export function TestFeatures({ features, limit }: { features: readonly TestFeature[]; limit?: number }) {
  const { colors } = useAppTheme();
  const shown = typeof limit === 'number' ? features.slice(0, limit) : features;
  return (
    <View style={{ gap: 6 }} accessibilityLabel="Kit features">
      {shown.map((f) => (
        <View key={f.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <FeatureIcon kind={f.kind} color={colors.textSecondary} />
          <Txt variant="caption" style={{ flexShrink: 1 }}>
            {f.label}
          </Txt>
        </View>
      ))}
    </View>
  );
}

/** Equal-size test card: image slot (thumbnail), family, title, summary, two features, price or "Not on sale yet". */
function TestCard({ e }: { e: StorefrontTest }) {
  const { colors } = useAppTheme();
  const accent = e.family ? FAMILY_ACCENT[e.family] : undefined;
  const price = isPurchasable(e) && e.price_paise !== null ? formatINR(e.price_paise) : e.previewOnly ? 'Not on sale yet' : 'Kit unavailable';
  const spoken = isPurchasable(e) && e.price_paise !== null ? spokenINR(e.price_paise) : e.previewOnly ? 'Preview only, not on sale yet' : 'Kit unavailable';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${e.title}. ${e.summary} ${spoken}.`}
      accessibilityHint="Opens the test"
      onPress={() => router.push({ pathname: '/catalog/test/[id]', params: { id: e.id } })}
      style={({ pressed }) => ({
        flexDirection: 'row',
        gap: 12,
        minHeight: 148,
        padding: 12,
        borderRadius: 18,
        borderWidth: 1,
        borderColor: colors.border,
        borderLeftWidth: 4,
        borderLeftColor: accent ?? colors.border,
        backgroundColor: colors.surface,
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <Thumb media={e.test ? kitGalleryMedia(e.title, e.media) : e.media} label={e.title} accent={accent} size={88} />
      <View style={{ flex: 1, gap: 4 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
          <Txt variant="label" tone="secondary">
            {e.family ? FAMILY_LABEL[e.family] : 'Test'}
          </Txt>
          {e.previewOnly ? (
            <View style={{ borderWidth: 1, borderStyle: 'dashed', borderColor: colors.textMuted, borderRadius: 999, paddingHorizontal: 8 }}>
              <Txt variant="caption" tone="muted">
                Preview only
              </Txt>
            </View>
          ) : null}
        </View>
        <Txt variant="bodyStrong" numberOfLines={2}>
          {e.title}
        </Txt>
        <Txt variant="caption" tone="muted" numberOfLines={2}>
          {e.summary}
        </Txt>
        {e.presentation ? <TestFeatures features={e.presentation.features} limit={2} /> : null}
        <Txt variant={isPurchasable(e) ? 'data' : 'caption'} tone={isPurchasable(e) ? 'text' : 'muted'}>
          {price}
        </Txt>
      </View>
    </Pressable>
  );
}

export function TestsSection() {
  const { previewTests } = useCatalog();
  const [state, retry] = useCatalogRead((s) => s.listTests(), 'tests');
  const entries = state.s === 'ok' ? buildStorefrontTests(state.data, { preview: previewTests }) : [];
  return (
    <View style={{ gap: 10 }}>
      <Txt tone="muted">Each test has its own page with how it works and the kit it uses.</Txt>
      <PreviewLabel />
      {entries.some((e) => e.previewOnly) ? (
        <Banner title="Synthetic preview" body="Tests marked “Preview only” use working labels and can’t be bought yet." />
      ) : null}
      {state.s === 'loading' ? <ListLoading label="Loading tests…" /> : null}
      {state.s === 'error' ? <ReadError message={state.message} onRetry={retry} what="tests" /> : null}
      {state.s === 'ok' && !entries.length ? <Banner title="No tests yet" body="No tests are published yet. Check back soon." /> : null}
      {entries.map((e) => (
        <TestCard key={e.id} e={e} />
      ))}
    </View>
  );
}

/** Relay 29: the fixture `*-bundle` products (still offered on journey screens). */
export const isCombo = (p: { slug: string }) => p.slug.endsWith('-bundle');

/**
 * Products (Relay 30): with `marketplace`, matches the website's Marketplace
 * list — priced products only, without the fixture bundles that Combos replace.
 */
export function ProductsSection({ marketplace = false }: { marketplace?: boolean } = {}) {
  const [all, retry] = useCatalogRead((s) => s.listProducts(), 'products');
  const state = all.s === 'ok' && marketplace ? { ...all, data: all.data.filter((p) => fromPrice(p) !== null && !isLegacyFixtureBundle(p)) } : all;
  return (
    <View style={{ gap: 10 }}>
      <Txt tone="muted">Accessories and supplies, separate from tests.</Txt>
      <PreviewLabel />
      {state.s === 'loading' ? <ListLoading label="Loading products…" /> : null}
      {state.s === 'error' ? <ReadError message={state.message} onRetry={retry} what="products" /> : null}
      {state.s === 'ok' && !state.data.length ? <Banner title="No products yet" body="No products are published yet. Check back soon." /> : null}
      {state.s === 'ok'
        ? state.data.map((p) => {
            const fp = fromPrice(p);
            const some = p.skus.some((x) => !x.available);
            return (
              <CatalogRow
                key={p.id}
                title={p.title}
                detail={`${p.category ? `${FAMILY_LABEL[p.category]} · ` : ''}${p.skus.length} ${p.skus.length === 1 ? 'size' : 'sizes'}${some ? ' · some unavailable' : ''}`}
                price={fp ? `${fp.several ? 'From ' : ''}${formatINR(fp.paise)}` : 'Unavailable'}
                priceLabel={fp ? `${fp.several ? 'From ' : ''}${spokenINR(fp.paise)}` : 'Unavailable'}
                leading={<Thumb media={productGalleryMedia(p)} label={p.title} size={marketplace ? 72 : 56} />}
                onPress={() => router.push({ pathname: '/catalog/product/[slug]', params: { slug: p.slug } })}
              />
            );
          })
        : null}
    </View>
  );
}

export function SizePicker({ skus, value, onChange }: { skus: Sku[]; value: string | null; onChange: (id: string) => void }) {
  const { colors } = useAppTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Size" style={{ gap: 8 }}>
      <Txt variant="label">Size</Txt>
      {skus.map((s) => {
        const checked = s.id === value;
        return (
          <Pressable
            key={s.id}
            accessibilityRole="radio"
            accessibilityState={{ checked, disabled: !s.available }}
            accessibilityLabel={`${skuLabel(s)} ${s.format}, ${s.available ? spokenINR(s.price_paise) : 'unavailable'}`}
            disabled={!s.available}
            onPress={() => onChange(s.id)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
              minHeight: 52,
              paddingVertical: 8,
              paddingHorizontal: 14,
              borderRadius: 14,
              borderWidth: checked ? 2 : 1.5,
              borderStyle: s.available ? 'solid' : 'dashed',
              borderColor: checked ? colors.textSecondary : colors.border,
              backgroundColor: colors.surface,
            }}
          >
            <View
              style={{
                width: 20,
                height: 20,
                borderRadius: 10,
                borderWidth: 2,
                borderColor: s.available ? colors.textSecondary : colors.border,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {checked ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.textSecondary }} /> : null}
            </View>
            <View style={{ flex: 1 }}>
              <Txt variant="bodyStrong" tone={s.available ? 'text' : 'muted'}>
                {skuLabel(s)} <Txt variant="caption" tone="muted">{s.format}</Txt>
              </Txt>
            </View>
            <Txt variant={s.available ? 'data' : 'caption'} tone={s.available ? 'text' : 'muted'}>
              {s.available ? formatINR(s.price_paise) : 'Unavailable'}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Selected SKU state that resets to the default when the product changes. */
export function useSelectedSku(skus: Sku[] | undefined, initial: string | null) {
  const [id, setId] = useState<string | null>(initial);
  useEffect(() => setId(initial), [initial]);
  return [skus?.find((s) => s.id === id) ?? null, setId] as const;
}
