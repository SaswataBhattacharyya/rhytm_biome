'use client';

/**
 * Relay 31 · the website's account updates, from the same rules as the app
 * (`careUpdates` in @rb-lab/shared): the connected pilot's `/v1/me/bootstrap`
 * when the API is configured, plus the reviewer fixtures — sim2 (Scalp kit,
 * `start-dev.sh --sim sim2`) and sim3 / competing updates
 * (`--sim sim3`, `--sim competing`). Sign-out or an account switch drops the
 * copy, so another account's updates are never shown.
 */
import { useEffect, useState } from 'react';
import {
  careUpdates, fetchCareSnapshot, mergeSnapshots, scalpSnapshot, scenarioSnapshot, SCALP_REVIEW_ORDER_ID,
  type AccountUpdate, type CareSnapshot, type UpdateTarget,
} from '@rb-lab/shared';
import { useDailySession } from '../DailySession';
import { useCart } from '../cart/CartProvider';

const SCENARIO = process.env.NODE_ENV === 'development' && process.env.NEXT_PUBLIC_RB_CATALOG_SOURCE !== 'api'
  && (process.env.NEXT_PUBLIC_RB_REVIEW_SCENARIO === 'sim3' || process.env.NEXT_PUBLIC_RB_REVIEW_SCENARIO === 'competing')
  ? process.env.NEXT_PUBLIC_RB_REVIEW_SCENARIO : null;

export function useCare(): { updates: AccountUpdate[]; snapshot: CareSnapshot | null; cached: boolean; scenario: typeof SCENARIO } {
  const daily = useDailySession();
  const { placementState, scalpReview } = useCart();
  const userId = daily?.state.status === 'signedIn' ? daily.state.userId : null;
  const apiBase = daily?.backend.mode === 'connected' ? process.env.NEXT_PUBLIC_RB_API_BASE : undefined;
  const [connected, setConnected] = useState<{ userId: string; snapshot: CareSnapshot; cached: boolean } | null>(null);

  useEffect(() => {
    setConnected(null);
    if (!apiBase || !daily || !userId) return;
    let live = true;
    daily.manager.authorized((token) => fetchCareSnapshot(apiBase, token))
      .then((snapshot) => { if (live) setConnected({ userId, snapshot, cached: false }); })
      .catch(() => { if (live) setConnected((c) => (c && c.userId === userId ? { ...c, cached: true } : null)); });
    return () => { live = false; };
  }, [apiBase, daily, userId]);

  if (!userId) return { updates: [], snapshot: null, cached: false, scenario: SCENARIO };
  const own = connected?.userId === userId ? connected : null;
  const snapshot = mergeSnapshots([
    own?.snapshot ?? null,
    scalpReview ? scalpSnapshot(scalpReview.step) : null,
    SCENARIO ? scenarioSnapshot(SCENARIO) : null,
  ]);
  return { updates: careUpdates({ attempt: !!placementState?.attempt, care: snapshot }), snapshot, cached: !!own?.cached, scenario: SCENARIO };
}

/** Website destination for an update. */
export function updateHref(target: UpdateTarget): string {
  switch (target.kind) {
    case 'test':
      return target.orderId === SCALP_REVIEW_ORDER_ID ? `/orders/${target.orderId}` : `/account/tests#test-${target.testId}`;
    case 'order':
      return `/orders/${target.orderId}`;
    case 'report':
      return `/account/reports?report=${target.reportId}`;
    default:
      return '/checkout';
  }
}
