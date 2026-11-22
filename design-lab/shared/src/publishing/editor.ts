/**
 * Visibility editor controller (Relay 13) — platform-neutral state machine
 * behind the Admin Hub › Visibility screen.
 *
 * Access is established ONLY by the protected GET: until it succeeds the
 * screen renders no publishing controls. A 401 (after the session's single
 * refresh) is "signed out"; a 403 is "no publishing permission". Nothing in a
 * URL, local setting or client claim can grant access.
 *
 * Save:
 *   - one atomic PUT of both switches with base_revision = published revision
 *     and a fresh Idempotency-Key;
 *   - edits stay local (never shown to customers) until the server confirms;
 *   - no response (lost acknowledgement) → `uncertain`: Retry sends the EXACT
 *     same body and key, so a committed save replays instead of duplicating;
 *   - 5xx → `failed`: edits kept; Retry resends the same body and key;
 *   - REVISION_CONFLICT → `conflict`: the latest published values are shown
 *     beside the editor's edits (nothing discarded). Only the rows THIS editor
 *     changed are carried onto the latest values, so another editor's change
 *     to a different row is never overwritten; "Apply my edits" saves that
 *     merge on the NEW base with a NEW key;
 *   - changing a checkbox drops the pending request, so the next save gets a
 *     new key (reusing a key with a different body is IDEMPOTENCY_CONFLICT).
 */
import { isDailyError, type DailyError } from '../daily/backend';
import type { VisibilityAdminPort } from './ports';
import {
  PUBLISHED_VISIBILITY_KEYS,
  changedKeys,
  newPublishKey,
  sameHidden,
  type HiddenSettings,
  type PublishedVisibilityKey,
  type PublishedVisibility,
  type VisibilityPublishBody,
} from './visibility';

/** Page-memory holder for a draft kept across a sign-in round trip. */
export interface DraftStash {
  value: { base: number; draft: HiddenSettings; owner: string | null } | null;
}

/** Minimal slice of SessionManager the editor needs. */
export interface AuthorizedRunner {
  authorized<T>(work: (accessToken: string) => Promise<T>): Promise<T>;
}

export type EditorPhase = 'idle' | 'publishing' | 'success' | 'failed' | 'uncertain' | 'conflict';

export type EditorState =
  | { s: 'loading' }
  | { s: 'signedOut'; reason: 'none' | 'expired' }
  | { s: 'denied' }
  | { s: 'unavailable'; message: string }
  | {
      s: 'ready';
      published: PublishedVisibility;
      draft: HiddenSettings;
      phase: EditorPhase;
      /** Present in `conflict`: newest published revision from the server. */
      latest: PublishedVisibility | null;
      /** In `conflict`: the rows this editor changed (carried onto `latest`). */
      edited: PublishedVisibilityKey[];
      message: string | null;
      /** Request kept for an exact retry (failed / uncertain). */
      pending: { key: string; body: VisibilityPublishBody } | null;
      /** Last revision this editor published (for the success notice). */
      saved: PublishedVisibility | null;
      attempts: number;
    };

type Listener = (s: EditorState) => void;

export class VisibilityEditorController {
  private st: EditorState = { s: 'loading' };
  private listeners = new Set<Listener>();
  /**
   * Draft kept across a sign-out so signing in again (same account) resumes
   * it. Held in page memory only (the stash outlives this controller when the
   * page goes to sign-in and back); never written to storage.
   */
  private localStash: DraftStash['value'] = null;
  private get retained() {
    return this.opts.stash ? this.opts.stash.value : this.localStash;
  }
  private set retained(v: DraftStash['value']) {
    if (this.opts.stash) this.opts.stash.value = v;
    else this.localStash = v;
  }
  private loadGen = 0;
  /** Requests sent (for evidence): key + body + outcome. */
  readonly log: { key: string; body: VisibilityPublishBody; outcome: string }[] = [];

  constructor(
    private readonly admin: VisibilityAdminPort,
    private readonly session: AuthorizedRunner,
    private readonly opts: {
      newKey?: () => string;
      onPublished?: (v: PublishedVisibility) => void;
      stash?: DraftStash;
      /** Account id of the current/last session; a kept draft is only resumed by the same account. */
      owner?: () => string | null;
    } = {},
  ) {}

  get state() {
    return this.st;
  }

  subscribe(fn: Listener) {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private set(next: EditorState) {
    this.st = next;
    for (const fn of this.listeners) fn(next);
  }

  private patch(p: Partial<Extract<EditorState, { s: 'ready' }>>) {
    if (this.st.s !== 'ready') return;
    this.set({ ...this.st, ...p });
  }

  /** Protected GET. Call when the screen opens or after sign-in. */
  async load(signedIn: boolean): Promise<void> {
    const gen = ++this.loadGen;
    if (!signedIn) {
      this.keepDraft();
      this.set({ s: 'signedOut', reason: 'none' });
      return;
    }
    this.set({ s: 'loading' });
    try {
      const v = await this.session.authorized((t) => this.admin.get(t));
      if (gen !== this.loadGen) return;
      const r = this.retained;
      this.retained = null;
      const owner = this.opts.owner?.() ?? null;
      const draft = r && r.base === v.revision && r.owner === owner ? { ...r.draft } : { ...v.hidden };
      this.set({ s: 'ready', published: v, draft, phase: 'idle', latest: null, edited: [], message: null, pending: null, saved: null, attempts: 0 });
    } catch (e) {
      if (gen !== this.loadGen) return;
      this.fail(e, 'load');
    }
  }

  get dirty(): boolean {
    return this.st.s === 'ready' && !sameHidden(this.st.draft, this.st.published.hidden);
  }

  get changes(): PublishedVisibilityKey[] {
    return this.st.s === 'ready' ? changedKeys(this.st.published.hidden, this.st.draft) : [];
  }

  setHidden(key: PublishedVisibilityKey, hidden: boolean) {
    if (this.st.s !== 'ready' || this.st.phase === 'publishing') return;
    if (this.st.draft[key] === hidden) return;
    const draft = { ...this.st.draft, [key]: hidden };
    const edited = this.st.phase === 'conflict' && this.st.latest ? changedKeys(this.st.latest.hidden, draft) : this.st.edited;
    // A changed body needs a new key: drop the pending exact-retry request.
    this.patch({
      draft,
      edited,
      pending: null,
      phase: this.st.phase === 'conflict' ? 'conflict' : 'idle',
      message: this.st.phase === 'conflict' ? this.st.message : null,
    });
  }

  /** Reset the form to the published revision (or the latest one after a conflict). */
  reset() {
    if (this.st.s !== 'ready' || this.st.phase === 'publishing') return;
    const base = this.st.latest ?? this.st.published;
    this.patch({ published: base, draft: { ...base.hidden }, latest: null, edited: [], phase: 'idle', message: null, pending: null });
  }

  /** Save changes: new key, current base. */
  async save(): Promise<void> {
    if (this.st.s !== 'ready' || this.st.phase === 'publishing' || this.st.phase === 'conflict') return;
    if (!this.dirty) return;
    const body: VisibilityPublishBody = { base_revision: this.st.published.revision, hidden: { ...this.st.draft } };
    await this.send({ key: (this.opts.newKey ?? newPublishKey)(), body });
  }

  /** Retry the exact pending request (same body and key). */
  async retry(): Promise<void> {
    if (this.st.s !== 'ready' || !this.st.pending || this.st.phase === 'publishing') return;
    await this.send(this.st.pending);
  }

  /** After a conflict: deliberately reapply the edits on the new base with a new key. */
  async reapply(): Promise<void> {
    if (this.st.s !== 'ready' || this.st.phase !== 'conflict' || !this.st.latest) return;
    const latest = this.st.latest;
    this.patch({ published: latest, latest: null, edited: [], phase: 'idle', message: null, pending: null });
    if (!this.dirty) {
      this.patch({ message: 'The latest published settings already match your edits. Nothing to save.' });
      return;
    }
    await this.save();
  }

  private async send(req: { key: string; body: VisibilityPublishBody }) {
    if (this.st.s !== 'ready') return;
    this.patch({ phase: 'publishing', message: null, pending: req, attempts: this.st.attempts + 1 });
    try {
      const v = await this.session.authorized((t) => this.admin.publish(t, req.body, req.key));
      this.log.push({ key: req.key, body: req.body, outcome: `ok r${v.revision}` });
      if (this.st.s !== 'ready') return;
      this.patch({ published: v, draft: { ...v.hidden }, phase: 'success', pending: null, latest: null, edited: [], saved: v, message: null });
      this.opts.onPublished?.(v);
    } catch (e) {
      this.log.push({ key: req.key, body: req.body, outcome: isDailyError(e) ? `${e.status || e.kind} ${e.code}` : 'error' });
      await this.fail(e, 'save');
    }
  }

  private keepDraft() {
    if (this.st.s === 'ready' && this.dirty) this.retained = { base: this.st.published.revision, draft: { ...this.st.draft }, owner: this.opts.owner?.() ?? null };
  }

  private async fail(e: unknown, during: 'load' | 'save') {
    const err: DailyError | null = isDailyError(e) ? e : null;
    if (err && (err.kind === 'unauthorized' || err.kind === 'session_expired')) {
      this.keepDraft();
      this.set({ s: 'signedOut', reason: err.kind === 'session_expired' ? 'expired' : 'none' });
      return;
    }
    if (err && err.status === 403) {
      this.retained = null;
      this.set({ s: 'denied' });
      return;
    }
    if (during === 'load' || this.st.s !== 'ready') {
      this.set({
        s: 'unavailable',
        message: err?.kind === 'network' ? 'No connection to the publishing service.' : 'The publishing service is temporarily unavailable.',
      });
      return;
    }
    if (err?.code === 'REVISION_CONFLICT') {
      try {
        const latest = await this.session.authorized((t) => this.admin.get(t));
        if (this.st.s !== 'ready') return;
        const edited = changedKeys(this.st.published.hidden, this.st.draft);
        const merged: HiddenSettings = { ...latest.hidden };
        for (const k of edited) merged[k] = this.st.draft[k];
        this.patch({
          phase: 'conflict',
          latest,
          edited,
          draft: merged,
          pending: null,
          message: `Someone published revision ${latest.revision} while you were editing. Your edits are kept below.`,
        });
      } catch (e2) {
        this.patch({ phase: 'failed', pending: null, message: 'The published settings changed, and the latest values couldn’t be loaded. Reload to review them.' });
        if (isDailyError(e2) && (e2.status === 403 || e2.kind === 'unauthorized' || e2.kind === 'session_expired')) await this.fail(e2, 'save');
      }
      return;
    }
    if (err?.code === 'IDEMPOTENCY_CONFLICT') {
      this.patch({ phase: 'failed', pending: null, message: 'That save can’t be repeated with different settings. Choose Save changes to send a new save.' });
      return;
    }
    if (err?.kind === 'validation') {
      this.patch({ phase: 'failed', pending: null, message: 'The service rejected these settings. Reset the form and try again.' });
      return;
    }
    if (err?.kind === 'network') {
      this.patch({ phase: 'uncertain', message: 'No confirmation arrived. Your change may or may not have been published. Retry sends the same save, so it can’t publish twice.' });
      return;
    }
    this.patch({ phase: 'failed', message: 'Couldn’t publish right now. Your edits are kept. Retry sends the same save.' });
  }
}

export const EMPTY_HIDDEN: HiddenSettings = Object.fromEntries(PUBLISHED_VISIBILITY_KEYS.map((k) => [k, false])) as HiddenSettings;
