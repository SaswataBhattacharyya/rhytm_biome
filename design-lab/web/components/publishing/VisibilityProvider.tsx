'use client';

/**
 * Published catalogue visibility for the website (Relay 13).
 *
 * One VisibilityRefresher per page lifecycle (mounted in the root layout, so
 * client navigation keeps it). Triggers: page load, window focus, tab
 * becoming visible, back online, and a 30 s recheck while the tab is
 * visible (stopped when hidden). One read in flight; older revisions are
 * ignored; failures keep the last valid revision. Nothing is cached in
 * browser storage.
 *
 * Connected when the catalogue reads the API (NEXT_PUBLIC_RB_CATALOG_SOURCE=api
 * with NEXT_PUBLIC_RB_API_BASE); otherwise the SYNTHETIC publishing fixture,
 * whose publisher list is the synthetic staff account (service-side rule).
 */
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  FIXTURE_STAFF_ACCOUNT,
  VisibilityRefresher,
  publishedHiddenKeys,
  selectVisibilityBackends,
  type CatalogSectionKey,
  type DraftStash,
  type FixtureBackend,
  type RefreshState,
  type VisibilityBackends,
} from '@rb-lab/shared';
import { useDailySession } from '../DailySession';

interface Ctx {
  backends: VisibilityBackends;
  refresher: VisibilityRefresher;
  state: RefreshState;
  /** Published hidden keys (empty until known). */
  hidden: CatalogSectionKey[];
  /**
   * False until the first published answer (or a failed first read). The
   * optional description bodies wait for it, so a hidden one never flashes.
   */
  settled: boolean;
  /** Page-memory stash for an editor draft across a sign-in round trip (never stored). */
  draftStash: DraftStash;
}

const VisCtx = createContext<Ctx | null>(null);

export function VisibilityProvider({ children }: { children: ReactNode }) {
  const daily = useDailySession();
  const [{ backends, refresher, draftStash }] = useState(() => {
    const fx = daily?.backend.mode === 'fixture' ? (daily.backend as FixtureBackend) : null;
    const b = selectVisibilityBackends({
      catalogSource: process.env.NEXT_PUBLIC_RB_CATALOG_SOURCE,
      apiBase: process.env.NEXT_PUBLIC_RB_API_BASE,
      fixtureUserIdFor: fx ? (t) => fx.userIdFor(t) : undefined,
      fixturePublishers: [FIXTURE_STAFF_ACCOUNT.userId],
    });
    return { backends: b, refresher: new VisibilityRefresher(b.public), draftStash: { value: null } as DraftStash };
  });
  const [state, setState] = useState<RefreshState>(refresher.state);

  useEffect(() => {
    const off = refresher.subscribe((s) => {
      setState(s);
      if (s.current) document.documentElement.dataset.rbVisibilityRevision = String(s.current.revision);
    });
    const visible = () => document.visibilityState === 'visible';
    void refresher.start('load');
    refresher.setActive(visible(), 'load');
    const onFocus = () => void refresher.check('focus');
    const onVis = () => refresher.setActive(visible(), 'visible');
    const onOnline = () => void refresher.check('online');
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('online', onOnline);
    // Review hook for the SYNTHETIC fixture only (faults, audit) — never in connected mode.
    if (backends.fixture) (window as unknown as Record<string, unknown>).__rbVisibilityFixture = backends.fixture;
    (window as unknown as Record<string, unknown>).__rbVisibility = refresher;
    return () => {
      off();
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('online', onOnline);
      refresher.setActive(false);
    };
  }, [refresher, backends]);

  const value = useMemo<Ctx>(
    () => ({
      backends,
      refresher,
      state,
      hidden: publishedHiddenKeys(state.current),
      settled: state.current !== null || (state.lastCheckAt !== null && !state.checking),
      draftStash,
    }),
    [backends, refresher, state, draftStash],
  );
  return <VisCtx.Provider value={value}>{children}</VisCtx.Provider>;
}

/** Null outside the provider (isolated previews): callers fall back to checked-in defaults. */
export const usePublishedVisibility = () => useContext(VisCtx);
