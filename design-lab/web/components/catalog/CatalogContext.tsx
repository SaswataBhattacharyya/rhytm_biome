'use client';

/**
 * Catalogue data context for web (Relay 07).
 *
 * Source: the synthetic fixture by default; the connected adapter only when
 * the build sets NEXT_PUBLIC_RB_CATALOG_SOURCE=api with NEXT_PUBLIC_RB_API_BASE.
 * Review-only URL controls (never linked from navigation):
 *   ?catalog=sample|gallery|empty|slow|error|flaky   fixture scenario
 *   ?hide=test.description,product.description        hide optional sections
 *   ?testPreview=six|off                               six-test storefront preview
 *
 * Relay 12: the six-test preview (Gut, Skin, Vaginal, Infant, Pet, Protein)
 * is available through `testPreview=six`. Legacy fixture scenarios still
 * show it by default. Preview-only tests can never be added to a cart.
 *
 * Relay 13: `hidden` = the PUBLISHED revision's hidden keys (shared
 * VisibilityProvider) plus, in fixture previews only, the `?hide=` review
 * override. A connected catalogue always uses the published values. Until
 * the first published answer arrives the two optional description bodies
 * are held back, so a hidden description never flashes.
 *
 * Relay 15: the provider starts from the build's DEFAULT source and preview
 * setting (the same values on server and client), so a list rendered on the
 * server with `initial` data hydrates without a skeleton. The review
 * controls above still switch the source after mount.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  PUBLISHED_VISIBILITY_KEYS,
  isCatalogScenario,
  parseHiddenSections,
  selectCatalogSource,
  type CatalogSectionKey,
  type CatalogSource,
} from '@rb-lab/shared';
import { useCatalogueResource } from '@rb-lab/shared/src/catalog/useRead';
import { usePublishedVisibility } from '../publishing/VisibilityProvider';

interface Ctx {
  source: CatalogSource | null;
  hidden: CatalogSectionKey[];
  /** Show families missing from the active catalogue as preview-only entries. */
  previewTests: boolean;
  /** Keep ?catalog / ?hide review params on internal catalogue links. */
  withReview: (href: string) => string;
}

const CatalogCtx = createContext<Ctx>({ source: null, hidden: [], previewTests: false, withReview: (h) => h });

const ENV_SOURCE = process.env.NEXT_PUBLIC_RB_CATALOG_SOURCE;
const ENV_API = process.env.NEXT_PUBLIC_RB_API_BASE;
/** The default source for this build (no review scenario). */
const defaultSource = () => selectCatalogSource({ source: ENV_SOURCE, apiBase: ENV_API, defaultScenario: 'journeys' });

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ source: CatalogSource | null; hidden: CatalogSectionKey[]; previewTests: boolean; review: string }>(() => {
    const source = defaultSource();
    return { source, hidden: [], previewTests: false, review: '' };
  });
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const requested = q.get('catalog');
    const scenario = requested === 'journeys' && ENV_SOURCE === 'api' ? null : requested;
    const review = new URLSearchParams();
    if (isCatalogScenario(scenario)) review.set('catalog', scenario);
    if (q.get('hide')) review.set('hide', q.get('hide')!);
    const tp = q.get('testPreview');
    if (tp === 'six' || tp === 'off') review.set('testPreview', tp);
    setState((prev) => {
      // Keep the default source object unless a review scenario asks for another,
      // so a server-rendered list isn't fetched twice on mount.
      const source = isCatalogScenario(scenario)
        ? selectCatalogSource({ source: ENV_SOURCE, apiBase: ENV_API, scenario })
        : (prev.source ?? defaultSource());
      return {
      source,
      // Review override: fixture previews only. Connected clients use the published values.
      hidden: source.mode === 'fixture' ? parseHiddenSections(q.get('hide')) : [],
      previewTests: tp === 'six' || (tp !== 'off' && source.mode === 'fixture' && isCatalogScenario(scenario) && scenario !== 'journeys'),
      review: review.toString(),
      };
    });
  }, []);
  const withReview = useCallback((href: string) => (state.review ? `${href}${href.includes('?') ? '&' : '?'}${state.review}` : href), [state.review]);
  const published = usePublishedVisibility();
  const hidden = useMemo<CatalogSectionKey[]>(() => {
    const pub: CatalogSectionKey[] = !published ? [] : published.settled ? published.hidden : [...PUBLISHED_VISIBILITY_KEYS];
    return [...new Set([...pub, ...state.hidden])];
  }, [published, state.hidden]);
  return <CatalogCtx.Provider value={{ source: state.source, hidden, previewTests: state.previewTests, withReview }}>{children}</CatalogCtx.Provider>;
}

export const useCatalog = () => useContext(CatalogCtx);

export function useCatalogRead<T>(read: ((src: CatalogSource) => Promise<T>) | null, key: string, initial?: T) {
  const { source } = useCatalog();
  const published = usePublishedVisibility();
  return useCatalogueResource({
    source, key, read, initial, active: true,
    revision: published?.state.catalogueRevision ?? null,
    lastCheck: published?.state.lastOkAt ?? null,
  });
}
