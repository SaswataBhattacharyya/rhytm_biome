'use client';

/**
 * Catalogue inventory state for one Admin Hub page (Relay 14).
 *
 * One InventoryListController per page mount, reloaded whenever the in-memory
 * session changes. Initial filters come from the URL (`?search=&status=`) so
 * a direct link or reload restores them; filter changes rewrite the URL with
 * history.replaceState (no extra history entries, no navigation).
 *
 * Adapter: connected `GET /v1/admin/catalogue/{kind}` when the catalogue
 * reads the API, otherwise the SYNTHETIC inventory fixture (one per page
 * lifecycle, identity from the daily fixture, publisher = synthetic staff).
 */
import { useEffect, useMemo, useState } from 'react';
import {
  FIXTURE_STAFF_ACCOUNT,
  InventoryListController,
  normaliseFilters,
  selectInventoryPort,
  type FixtureBackend,
  type InventoryFilters,
  type InventoryKind,
  type InventoryPort,
  type InventoryState,
  type InventoryFixture,
} from '@rb-lab/shared';
import { useDailySession } from '../DailySession';

let shared: { port: InventoryPort; fixture: InventoryFixture | null } | null = null;

function inventoryPort(daily: ReturnType<typeof useDailySession>) {
  if (shared) return shared;
  const fx = daily?.backend.mode === 'fixture' ? (daily.backend as FixtureBackend) : null;
  shared = selectInventoryPort({
    catalogSource: process.env.NEXT_PUBLIC_RB_CATALOG_SOURCE,
    apiBase: process.env.NEXT_PUBLIC_RB_API_BASE,
    fixtureUserIdFor: fx ? (t) => fx.userIdFor(t) : undefined,
    fixturePublishers: [FIXTURE_STAFF_ACCOUNT.userId],
  });
  // Review hook for the SYNTHETIC fixture only (faults, latency, stats).
  if (shared.fixture && typeof window !== 'undefined') (window as unknown as Record<string, unknown>).__rbInventoryFixture = shared.fixture;
  return shared;
}

function filtersFromUrl(): Partial<InventoryFilters> {
  if (typeof window === 'undefined') return {};
  const q = new URLSearchParams(window.location.search);
  return normaliseFilters({ search: q.get('search') ?? '', status: (q.get('status') as InventoryFilters['status']) ?? null });
}

function writeUrl(f: InventoryFilters) {
  const q = new URLSearchParams();
  if (f.search) q.set('search', f.search);
  if (f.status) q.set('status', f.status);
  const qs = q.toString();
  const next = window.location.pathname + (qs ? `?${qs}` : '');
  if (next !== window.location.pathname + window.location.search) window.history.replaceState(window.history.state, '', next);
}

export function useInventory(kind: InventoryKind) {
  const daily = useDailySession();
  const manager = daily?.manager ?? null;
  const { port, fixture } = inventoryPort(daily);
  const controller = useMemo(() => (manager ? new InventoryListController(port, manager, kind, filtersFromUrl()) : null), [manager, port, kind]);
  const [state, setState] = useState<InventoryState | null>(controller?.state ?? null);
  const status = daily?.state.status ?? 'restoring';

  useEffect(() => {
    if (!controller) return;
    setState(controller.state);
    return controller.subscribe((s) => {
      setState(s);
      writeUrl(s.filters);
    });
  }, [controller]);

  useEffect(() => {
    if (!controller || status === 'restoring') return;
    void controller.load(status === 'signedIn', status === 'expired');
  }, [controller, status]);

  useEffect(() => {
    if (controller && fixture) (window as unknown as Record<string, unknown>).__rbInventory = controller;
  }, [controller, fixture]);

  return { controller, state, sessionStatus: status, mode: port.mode };
}
