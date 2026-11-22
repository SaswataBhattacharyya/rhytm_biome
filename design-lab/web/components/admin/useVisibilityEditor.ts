'use client';

/**
 * Admin access + visibility editor for the current page (Relay 13).
 *
 * Access is established only by the protected GET (VisibilityEditorController
 * .load). The controller is recreated per page mount and reloads whenever the
 * in-memory session changes (sign-in, sign-out, expiry). Nothing here reads a
 * role from the URL, local settings or token claims.
 */
import { useEffect, useMemo, useState } from 'react';
import { VisibilityEditorController, type EditorState } from '@rb-lab/shared';
import { useDailySession } from '../DailySession';
import { usePublishedVisibility } from '../publishing/VisibilityProvider';

export function useVisibilityEditor(): { controller: VisibilityEditorController | null; state: EditorState; sessionStatus: string } {
  const daily = useDailySession();
  const pub = usePublishedVisibility();
  const manager = daily?.manager ?? null;
  const admin = pub?.backends.admin ?? null;
  const refresher = pub?.refresher ?? null;
  const stash = pub?.draftStash;
  const controller = useMemo(
    () =>
      manager && admin && refresher
        ? new VisibilityEditorController(admin, manager, {
            // A confirmed publish refreshes this page's customer view immediately.
            onPublished: () => void refresher.check('published'),
            stash,
            owner: () => manager.state.userId,
          })
        : null,
    [manager, admin, refresher, stash],
  );
  const [state, setState] = useState<EditorState>({ s: 'loading' });
  const status = daily?.state.status ?? 'restoring';

  useEffect(() => {
    if (!controller) return;
    setState(controller.state);
    return controller.subscribe(setState);
  }, [controller]);

  useEffect(() => {
    if (!controller || status === 'restoring') return;
    void controller.load(status === 'signedIn');
  }, [controller, status]);

  useEffect(() => {
    // Review hook for the SYNTHETIC fixture only.
    if (controller && pub?.backends.mode === 'fixture') (window as unknown as Record<string, unknown>).__rbVisibilityEditor = controller;
  }, [controller, pub?.backends.mode]);

  return { controller, state: status === 'expired' && state.s === 'signedOut' ? { s: 'signedOut', reason: 'expired' } : state, sessionStatus: status };
}
