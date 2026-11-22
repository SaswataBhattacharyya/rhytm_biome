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
 * is on by default with the fixture catalogue and opt-in (`testPreview=six`)
 * with the connected one. Preview-only tests can never be added to a cart.
 *
 * Relay 13: `hidden` = the PUBLISHED revision's hidden keys (shared
 * VisibilityProvider) plus, in fixture previews only, the `?hide=` review
 * override. A connected catalogue always uses the published values. Until
 * the first published answer arrives the two optional description bodies
 * are held back, so a hidden description never flashes.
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

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ source: CatalogSource | null; hidden: CatalogSectionKey[]; previewTests: boolean; review: string }>({
    source: null,
    hidden: [],
    previewTests: false,
    review: '',
  });
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const scenario = q.get('catalog');
    const review = new URLSearchParams();
    if (isCatalogScenario(scenario)) review.set('catalog', scenario);
    if (q.get('hide')) review.set('hide', q.get('hide')!);
    const tp = q.get('testPreview');
    if (tp === 'six' || tp === 'off') review.set('testPreview', tp);
    const source = selectCatalogSource({
      source: process.env.NEXT_PUBLIC_RB_CATALOG_SOURCE,
      apiBase: process.env.NEXT_PUBLIC_RB_API_BASE,
      scenario: isCatalogScenario(scenario) ? scenario : null,
    });
    setState({
      source,
      // Review override: fixture previews only. Connected clients use the published values.
      hidden: source.mode === 'fixture' ? parseHiddenSections(q.get('hide')) : [],
      previewTests: tp === 'six' || (tp !== 'off' && source.mode === 'fixture'),
      review: review.toString(),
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

export type ReadState<T> =
  | { s: 'loading' }
  | { s: 'ok'; data: T }
  | { s: 'error'; message: string };

/**
 * Async read with retry. Responses from superseded reads (route change,
 * retry) are ignored.
 */
export function useCatalogRead<T>(read: ((src: CatalogSource) => Promise<T>) | null, deps: unknown[]): [ReadState<T>, () => void] {
  const { source } = useCatalog();
  const [state, setState] = useState<ReadState<T>>({ s: 'loading' });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!source || !read) return;
    let active = true;
    setState({ s: 'loading' });
    read(source).then(
      (data) => active && setState({ s: 'ok', data }),
      (e: unknown) =>
        active &&
        setState({ s: 'error', message: e instanceof Error && e.message ? e.message : 'The catalogue is temporarily unavailable.' }),
    );
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, attempt, ...deps]);
  return [state, useCallback(() => setAttempt((n) => n + 1), [])];
}
