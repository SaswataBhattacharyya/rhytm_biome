'use client';

/**
 * Catalogue copy editor state for one record (Relay 16).
 *
 * Access and content come only from the protected GET (CopyEditorController
 * .load), re-run whenever the in-memory session changes. Explicit sign-out
 * or a different account clears every kept draft; a session expiry keeps
 * the draft for the same account so signing in again resumes it.
 *
 * Adapter: connected `GET/PUT /v1/admin/catalogue/{kind}/{id}/copy` when the
 * catalogue reads the API, otherwise the SYNTHETIC copy fixture over the
 * synthetic inventory rows (labelled in the UI, never mixed with connected
 * data). A confirmed save asks this tab's customer view to re-check the
 * published catalogue revision at once.
 */
import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import {
  CopyEditorController,
  FIXTURE_STAFF_ACCOUNT,
  createCopyDraftStash,
  selectCopyPort,
  type CopyEditorState,
  type CopyFixture,
  type CopyKind,
  type CopyPort,
  type FixtureBackend,
} from '@rb-lab/shared';
import { useDailySession } from '../DailySession';
import { usePublishedVisibility } from '../publishing/VisibilityProvider';
import { inventoryPort } from './useInventory';

let shared: { port: CopyPort; fixture: CopyFixture | null } | null = null;
/** Page-memory drafts for this tab (never storage). */
const stash = createCopyDraftStash();
const loading: CopyEditorState = { s: 'loading' };
let stashOwner: string | null = null;
let watched: unknown = null;

/**
 * Clear kept drafts on explicit sign-out or an account change even when no
 * editor is open (e.g. signing out on another page), so the next session in
 * this tab never sees them. A session expiry keeps them for the same account.
 */
function watchSession(manager: NonNullable<ReturnType<typeof useDailySession>>['manager']) {
  if (watched === manager) return;
  watched = manager;
  manager.subscribe((s) => {
    if (s.status === 'signedOut' || (s.status === 'signedIn' && s.userId && stashOwner && s.userId !== stashOwner)) stash.entries.clear();
    if (s.status === 'signedOut') stashOwner = null;
    else if (s.status === 'signedIn' && s.userId) stashOwner = s.userId;
  });
}

function copyPort(daily: ReturnType<typeof useDailySession>) {
  if (shared) return shared;
  const fx = daily?.backend.mode === 'fixture' ? (daily.backend as FixtureBackend) : null;
  const inv = inventoryPort(daily);
  shared = selectCopyPort({
    catalogSource: process.env.NEXT_PUBLIC_RB_CATALOG_SOURCE,
    apiBase: process.env.NEXT_PUBLIC_RB_API_BASE,
    fixtureRows: inv.fixture?.rows,
    fixtureUserIdFor: fx ? (t) => fx.userIdFor(t) : undefined,
    fixturePublishers: [FIXTURE_STAFF_ACCOUNT.userId],
  });
  // Review hook for the SYNTHETIC fixture only (faults, latency, external edits, audit).
  if (shared.fixture && typeof window !== 'undefined') (window as unknown as Record<string, unknown>).__rbCopyFixture = shared.fixture;
  return shared;
}

export function useCopyEditor(kind: CopyKind, id: string) {
  const daily = useDailySession();
  const pub = usePublishedVisibility();
  const manager = daily?.manager ?? null;
  const refresher = pub?.refresher ?? null;
  const { port } = copyPort(daily);
  const status = daily?.state.status ?? 'restoring';
  const userId = daily?.state.userId ?? null;
  const discarded = useRef(false);

  if (manager) watchSession(manager);
  // Account-specific state: a different account never sees another's drafts.
  if (status === 'signedIn' && userId && stashOwner !== userId) {
    if (stashOwner) stash.entries.clear();
    stashOwner = userId;
  }

  const controller = useMemo(
    () =>
      manager
        ? new CopyEditorController(port, manager, kind, id, {
            stash,
            owner: () => manager.state.userId === userId ? userId : null,
            onSaved: () => void refresher?.check('published'),
          })
        : null,
    [manager, port, kind, id, userId, refresher],
  );
  const source = useMemo(() => ({
    subscribe: (notify: () => void) => controller?.subscribe(notify) ?? (() => {}),
    snapshot: () => controller?.state ?? loading,
  }), [controller]);
  const state = useSyncExternalStore(source.subscribe, source.snapshot, () => loading);

  useEffect(() => {
    if (!controller) return;
    discarded.current = false;
    return () => controller.leave(discarded.current);
  }, [controller]);

  useEffect(() => {
    if (!controller || status === 'restoring') return;
    if (status === 'signedOut') {
      stash.entries.clear();
      stashOwner = null;
      controller.forgetAll();
      return;
    }
    void controller.load(status === 'signedIn', status === 'expired');
  }, [controller, status]);

  useEffect(() => {
    if (controller && port.mode === 'fixture') (window as unknown as Record<string, unknown>).__rbCopyEditor = controller;
  }, [controller, port.mode]);

  return {
    controller,
    state,
    sessionStatus: status,
    mode: port.mode,
    /** Call before an explicit "Discard and leave" navigation. */
    markDiscarded: () => {
      discarded.current = true;
      controller?.dropDraft();
    },
  };
}
