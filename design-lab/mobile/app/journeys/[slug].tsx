/**
 * Relay 29 · native solution (journey) detail, mirroring the website's
 * /journeys/[slug]. Uses the shared PERSONAS / WELLNESS_PROGRAMMES data and
 * the active catalogue: the option's kit (matched by title, as on the web)
 * and its products, defaulting to Kit + products, plus the journey's combo
 * bundle where the catalogue has one. Purchases happen on the existing kit
 * and product screens (cart, sign-in return and checkout unchanged).
 * Intimate Health is couples-only (owner decision, 10 Dec 2026): old
 * ?option=individual links open Vaginal Wellness with a single-swab note. Scalp shows a Coming soon preview
 * label but keeps its purchase options.
 */
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { findJourney, formatINR, INTIMATE_INDIVIDUAL_REDIRECT, isRetiredIntimateIndividual, type Product, type TestType } from '@rb-lab/shared';
import { isCombo, ReadError } from '../../src/components/catalog';
import { Chevron } from '../../src/components/FeaturedBanner';
import { GuideLink } from '../../src/components/guide';
import { JourneyPhoto, SoonBadge } from '../../src/components/journeys';
import { MicrobeLoading } from '../../src/components/MicrobeLoading';
import { Banner, Chip, ListRow, Screen, Txt, s } from '../../src/components/ui';
import { useCatalogRead } from '../../src/data/CatalogProvider';
import { COMING_SOON_JOURNEYS } from '../../src/data/featured';
import { useAppTheme } from '../../src/theme/ThemeProvider';

/** Journey → its JOURNEY_BUNDLES key, where the name differs. */
const COMBO_FOR: Record<string, string> = { 'intimate-health': 'intimate-care', 'vaginal-wellness': 'intimate-care', 'scalp-health': 'scalp-care' };

export default function JourneyScreen() {
  const { slug, option, from } = useLocalSearchParams<{ slug: string; option?: string; from?: string }>();
  const { width } = useWindowDimensions();
  const entry = findJourney(String(slug ?? ''));
  const [tests, retryTests] = useCatalogRead((src) => src.listTests(), 'tests');
  const [products, retryProducts] = useCatalogRead((src) => src.listProducts(), 'products');

  if (isRetiredIntimateIndividual(slug, option)) {
    return <Redirect href={{ pathname: '/journeys/[slug]', params: { slug: INTIMATE_INDIVIDUAL_REDIRECT.slug, from: INTIMATE_INDIVIDUAL_REDIRECT.from } }} />;
  }
  if (!entry) {
    return (
      <Screen header={false}>
        <BackToExplore section="solutions" label="Solutions" />
        <Banner title="This solution isn’t available" body="It may have moved. Browse Solutions for current solutions." />
      </Screen>
    );
  }
  const { journey, kind } = entry;
  const selected = journey.options.find((o) => o.key === option) ?? journey.options[0];
  const soon = COMING_SOON_JOURNEYS.has(journey.slug);
  const testList: TestType[] = tests.s === 'ok' ? tests.data : [];
  const productList: Product[] = products.s === 'ok' ? products.data : [];
  const kits = testList.filter((t) => t.title.toLowerCase() === selected.kit.toLowerCase());
  const kit = kits.length === 1 ? kits[0] : null;
  const items = selected.productSlugs.flatMap((ps) => productList.filter((p) => p.slug === ps));
  const combo = productList.find((p) => isCombo(p) && p.slug === `${COMBO_FOR[journey.slug] ?? journey.slug}-bundle`);
  const loading = tests.s === 'loading' || products.s === 'loading';

  return (
    <Screen header={false}>
      {from === 'home'
        ? <BackToExplore section="home" label="Home" />
        : from === 'solutions'
          ? <BackToExplore section="solutions" label="Solutions" />
          : from === 'kit-finder'
            ? <BackToExplore section="solutions" label="Your suggestion" />
            : from === 'marketplace'
              ? <BackToExplore section="combos" label="Shop" />
          : <BackToExplore section={kind === 'persona' ? 'personas' : 'wellness'} label={kind === 'persona' ? 'Personas' : 'Wellness programs'} />}
      <JourneyPhoto slug={journey.slug} height={Math.round((width - 32) / 1.5)} />
      <View style={{ gap: 6, alignItems: 'flex-start' }}>
        {soon ? <SoonBadge /> : null}
        <Txt variant="display" accessibilityRole="header">{journey.title}</Txt>
        <Txt tone="secondary">{journey.description}</Txt>
        <GuideLink />
      </View>
      {from === INTIMATE_INDIVIDUAL_REDIRECT.from && journey.slug === INTIMATE_INDIVIDUAL_REDIRECT.slug
        ? <Banner title={INTIMATE_INDIVIDUAL_REDIRECT.note} body="The Intimate Health kit is for couples: it has a swab for each partner." />
        : null}
      {soon ? <Banner title="Coming soon · preview" body="You can look through Scalp Health now. Its kit and products remain sandbox items." /> : null}

      {journey.options.length > 1 ? (
        <View style={s.row} accessibilityRole="radiogroup" accessibilityLabel="Testing options">
          {journey.options.map((o) => (
            <Chip key={o.key} label={o.label ?? o.kit} selected={o.key === selected.key}
              onPress={() => router.setParams({ option: o.key })} />
          ))}
        </View>
      ) : null}

      <Txt variant="title" accessibilityRole="header" style={{ marginTop: 6 }}>Kit + products</Txt>
      {loading ? <MicrobeLoading>Loading purchase options…</MicrobeLoading> : null}
      {tests.s === 'error' ? <ReadError message={tests.message} onRetry={retryTests} what="kits" /> : null}
      {products.s === 'error' ? <ReadError message={products.message} onRetry={retryProducts} what="products" /> : null}
      {tests.s === 'ok' ? (
        kit ? (
          <ListRow title={kit.title} detail={`Kit · ${formatINR(kit.price_paise)}`} accessibilityHint="Opens the kit"
            onPress={() => router.push({ pathname: '/catalog/test/[id]', params: { id: kit.id, journey: journey.slug } })} />
        ) : (
          <Banner title={selected.kit} body="This kit isn’t in the current catalogue. Browse Shop for available kits." />
        )
      ) : null}
      {items.map((p) => (
        <ListRow key={p.id} title={p.title} detail={`Product${p.skus[0] ? ` · ${formatINR(p.skus[0].price_paise)}` : ''}`}
          accessibilityHint="Opens the product" onPress={() => router.push({ pathname: '/catalog/product/[slug]', params: { slug: p.slug } })} />
      ))}
      {combo ? (
        <>
          <Txt variant="heading" accessibilityRole="header" style={{ marginTop: 6 }}>Combo</Txt>
          <ListRow title={combo.title} detail={`Product bundle${combo.skus[0] ? ` · ${formatINR(combo.skus[0].price_paise)}` : ''} · kit sold separately`}
            accessibilityHint="Opens the bundle" onPress={() => router.push({ pathname: '/catalog/product/[slug]', params: { slug: combo.slug } })} />
        </>
      ) : null}
      <Txt variant="caption" tone="muted">Sandbox items and prices. Each item opens its own page with Add to cart.</Txt>
    </Screen>
  );
}

function BackToExplore({ section, label }: { section: string; label: string }) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Back to ${label}`}
      onPress={() => (router.canGoBack() ? router.back() : section === 'home' ? router.replace('/')
        : section === 'solutions' ? router.replace('/solutions')
        : section === 'combos' ? router.replace({ pathname: '/marketplace', params: { filter: 'combos' } })
          : router.replace({ pathname: '/discover/[section]', params: { section } }))}
      hitSlop={8}
      style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start' }}
    >
      <Chevron dir="left" color={colors.textSecondary} size={18} />
      <Txt variant="bodyStrong" tone="secondary">{label}</Txt>
    </Pressable>
  );
}
