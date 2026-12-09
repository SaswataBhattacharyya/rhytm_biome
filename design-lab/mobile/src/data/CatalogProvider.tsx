/**
 * Android catalogue source (Relay 07).
 *
 * The synthetic fixture is the explicit default. The connected adapter is used
 * only when the build sets EXPO_PUBLIC_RB_CATALOG_SOURCE=api together with
 * EXPO_PUBLIC_RB_API_BASE. Reviewer mode (Profile → Reviewer tools) can pick a
 * fixture scenario and hide optional sections for this session; neither
 * appears in ordinary navigation.
 *
 * Relay 12: the six-test storefront preview (Gut, Skin, Vaginal, Infant,
 * Pet, Protein) is on by default with the fixture catalogue and opt-in with
 * the connected one (Reviewer tools → Six-test preview). Preview-only tests
 * never reach a cart.
 *
 * Relay 13: published catalogue visibility. One shared VisibilityRefresher
 * per app lifecycle reads GET /v1/app/layouts/catalogue-visibility on app
 * launch, when the app returns to the foreground (AppState active) and every
 * 30 s while active; it stops in the background. One read in flight, older
 * revisions ignored, failures keep the last valid revision. A connected app
 * caches the last valid public revision in AsyncStorage, scoped to the
 * configured API (validated on load). `hidden` = published hidden keys plus
 * the Reviewer tools toggles (a deliberate reviewer mode). The optional
 * description bodies wait for the first published answer (cache or network)
 * so a hidden one never flashes.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useIsFocused } from '@react-navigation/native';
import { useCatalogueResource } from '@rb-lab/shared/src/catalog/useRead';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  CATALOG_SECTIONS,
  PUBLISHED_VISIBILITY_KEYS,
  VisibilityRefresher,
  publishedHiddenKeys,
  selectCatalogSource,
  selectVisibilityBackends,
  type RefreshState,
  type CatalogScenario,
  type CatalogSectionKey,
  type CatalogSource,
} from '@rb-lab/shared';

interface CatalogCtx {
  source: CatalogSource;
  scenario: CatalogScenario | null;
  setScenario: (s: CatalogScenario | null) => void;
  /** Effective hidden keys: published + Reviewer tools. Renderers use this. */
  hidden: CatalogSectionKey[];
  /** Reviewer tools toggles only. */
  reviewerHidden: CatalogSectionKey[];
  toggleHidden: (k: CatalogSectionKey) => void;
  /** Show families missing from the active catalogue as preview-only entries. */
  previewTests: boolean;
  testPreview: TestPreviewSetting;
  setTestPreview: (v: TestPreviewSetting) => void;
  /** Published visibility refresh state (Reviewer tools readout). */
  published: RefreshState;
  publishedMode: 'connected' | 'fixture';
  checkPublished: () => void;
}

export type TestPreviewSetting = 'auto' | 'six' | 'off';

const Ctx = createContext<CatalogCtx | null>(null);

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [scenario, setScenario] = useState<CatalogScenario | null>(null);
  const [hidden, setHidden] = useState<CatalogSectionKey[]>([]);
  const [testPreview, setTestPreview] = useState<TestPreviewSetting>('auto');
  const source = useMemo(
    () => selectCatalogSource({ source: process.env.EXPO_PUBLIC_RB_CATALOG_SOURCE, apiBase: process.env.EXPO_PUBLIC_RB_API_BASE, scenario, defaultScenario: 'journeys' }),
    [scenario],
  );
  // One refresher per app lifecycle (not per catalogue scenario).
  const [{ refresher, publishedMode }] = useState(() => {
    const b = selectVisibilityBackends({ catalogSource: process.env.EXPO_PUBLIC_RB_CATALOG_SOURCE, apiBase: process.env.EXPO_PUBLIC_RB_API_BASE });
    return {
      publishedMode: b.mode,
      refresher: new VisibilityRefresher(b.public, {
        cache:
          b.mode === 'connected'
            ? { getItem: (k) => AsyncStorage.getItem(k), setItem: (k, v) => AsyncStorage.setItem(k, v) }
            : null,
      }),
    };
  });
  const [published, setPublished] = useState<RefreshState>(refresher.state);
  useEffect(() => {
    const off = refresher.subscribe(setPublished);
    void refresher.start('launch');
    refresher.setActive(AppState.currentState === 'active', 'launch');
    const sub = AppState.addEventListener('change', (s) => refresher.setActive(s === 'active', 'foreground'));
    return () => {
      off();
      sub.remove();
      refresher.setActive(false);
    };
  }, [refresher]);
  const checkPublished = useCallback(() => void refresher.check('manual'), [refresher]);
  const settled = published.current !== null || (published.lastCheckAt !== null && !published.checking);
  const effectiveHidden = useMemo(
    () => [...new Set([...(settled ? publishedHiddenKeys(published.current) : [...PUBLISHED_VISIBILITY_KEYS]), ...hidden])],
    [settled, published, hidden],
  );
  const toggleHidden = useCallback(
    (k: CatalogSectionKey) => setHidden((h) => (h.includes(k) ? h.filter((x) => x !== k) : [...h, k]).filter((x) => x in CATALOG_SECTIONS)),
    [],
  );
  const previewTests = testPreview === 'six' || (testPreview === 'auto' && source.mode === 'fixture');
  const value = useMemo(
    () => ({
      source,
      scenario,
      setScenario,
      hidden: effectiveHidden,
      reviewerHidden: hidden,
      toggleHidden,
      previewTests,
      testPreview,
      setTestPreview,
      published,
      publishedMode,
      checkPublished,
    }),
    [source, scenario, effectiveHidden, hidden, toggleHidden, previewTests, testPreview, published, publishedMode, checkPublished],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCatalog(): CatalogCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error('useCatalog outside CatalogProvider');
  return v;
}

export function useCatalogRead<T>(read: (src: CatalogSource) => Promise<T>, key: string) {
  const { source, published } = useCatalog();
  const active = useIsFocused();
  return useCatalogueResource({
    source, key, read, active,
    revision: published.catalogueRevision,
    lastCheck: published.lastOkAt,
  });
}
