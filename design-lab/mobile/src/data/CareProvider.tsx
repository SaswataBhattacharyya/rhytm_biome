/**
 * Relay 31 · account updates for Our Solutions and Account (one source, one
 * set of rules: `careUpdates` in @rb-lab/shared).
 *
 * - Connected (EXPO_PUBLIC_RB_API_BASE set and signed in): the pilot API's
 *   `/v1/me/bootstrap` projection, re-read on focus and when the app returns
 *   to the foreground. A failed read keeps the last copy and marks it cached.
 * - Reviewer fixtures: sim2 (Scalp kit steps from CartProvider) and the sim3
 *   or competing-updates scenarios started from Reviewer tools.
 *
 * Signing out or switching account clears the copy so no other account's
 * updates are ever shown.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import {
  careUpdates, fetchCareSnapshot, mergeSnapshots, scalpSnapshot, scenarioSnapshot,
  type AccountUpdate, type CareScenario, type CareSnapshot, type CareTest,
} from '@rb-lab/shared';
import { useCart } from './CartProvider';
import { useDaily } from './DailyProvider';

type Connected = { userId: string; snapshot: CareSnapshot; cached: boolean } | null;

interface CareCtx {
  updates: AccountUpdate[];
  snapshot: CareSnapshot | null;
  /** True when the connected copy could not be refreshed. */
  cached: boolean;
  /** Reviewer scenario (sim3 or competing), when one is running. */
  scenario: Exclude<CareScenario, 'sim2'> | null;
  setScenario: (s: Exclude<CareScenario, 'sim2'> | null) => void;
  scenariosAvailable: boolean;
  refresh: () => void;
  findTest: (id: string) => CareTest | null;
}

const Ctx = createContext<CareCtx | null>(null);

export function CareProvider({ children }: { children: ReactNode }) {
  const { session, manager, backend } = useDaily();
  const { scalpReview, placementState } = useCart();
  const signedIn = session.status === 'signedIn';
  const userId = signedIn ? session.userId : null;
  const apiBase = backend.mode === 'connected' ? process.env.EXPO_PUBLIC_RB_API_BASE : undefined;
  const scenariosAvailable = __DEV__ || process.env.EXPO_PUBLIC_RB_REVIEW_SCENARIOS === '1';
  const [scenario, setScenario] = useState<Exclude<CareScenario, 'sim2'> | null>(null);
  const [connected, setConnected] = useState<Connected>(null);
  const request = useRef(0);

  const refresh = useCallback(() => {
    if (!apiBase || !manager || !userId) return;
    const id = ++request.current;
    manager.authorized((token) => fetchCareSnapshot(apiBase, token))
      .then((snapshot) => { if (id === request.current) setConnected({ userId, snapshot, cached: false }); })
      .catch(() => { if (id === request.current) setConnected((c) => (c && c.userId === userId ? { ...c, cached: true } : null)); });
  }, [apiBase, manager, userId]);

  // Account switch or sign-out: drop the previous account's copy and scenario.
  useEffect(() => {
    request.current += 1;
    setConnected(null);
    if (!userId) setScenario(null);
    refresh();
  }, [userId, refresh]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') refresh(); });
    return () => sub.remove();
  }, [refresh]);

  const value = useMemo<CareCtx>(() => {
    const own = connected && connected.userId === userId ? connected : null;
    const snapshot = signedIn
      ? mergeSnapshots([
        own?.snapshot ?? null,
        scalpReview ? scalpSnapshot(scalpReview.step) : null,
        scenario ? scenarioSnapshot(scenario) : null,
      ])
      : null;
    const updates = signedIn ? careUpdates({ attempt: !!placementState?.attempt, care: snapshot }) : [];
    return {
      updates,
      snapshot,
      cached: !!own?.cached,
      scenario,
      setScenario,
      scenariosAvailable,
      refresh,
      findTest: (id) => snapshot?.tests.find((t) => t.id === id) ?? null,
    };
  }, [connected, userId, signedIn, scalpReview, scenario, placementState?.attempt, scenariosAvailable, refresh]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCare(): CareCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error('useCare outside CareProvider');
  return v;
}
