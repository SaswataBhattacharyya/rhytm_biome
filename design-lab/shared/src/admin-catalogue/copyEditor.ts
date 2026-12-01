/**
 * Catalogue copy editor controller (Relay 16) — platform-neutral state behind
 * Admin Hub › Catalogue › Tests | Products › Edit copy.
 *
 * Access and content come ONLY from the protected GET: nothing editable
 * renders before it succeeds. 401 (after the session's single refresh) →
 * signed out; 403 → denied; 404 or an invalid id → missing.
 *
 * Save (PUT, base_revision = revision the draft was written against):
 *   - a fresh Idempotency-Key per new body; editing a field drops the kept
 *     request, so a changed body never reuses a key;
 *   - no response, or a 2xx that fails validation → `uncertain`: Retry sends
 *     the EXACT same body and key (a committed save replays, never repeats);
 *   - 5xx → `failed`: draft kept; Retry sends the same body and key;
 *   - while `saving`, further save/retry calls are ignored (no duplicates);
 *   - REVISION_CONFLICT → `conflict`: the latest server version is fetched
 *     and shown beside the staff draft. Fields staff edited keep their text;
 *     a field they didn't touch takes the latest text (so another editor's
 *     change to it isn't overwritten). Nothing is saved
 *     until staff confirm they reviewed it; then the draft is saved on the
 *     NEW revision with a NEW key. "Use the latest version" replaces the
 *     draft instead. Never overwritten automatically;
 *   - IDEMPOTENCY_CONFLICT → fresh read; if the record moved this becomes a
 *     conflict, otherwise staff send it again as a new save (new key).
 *
 * Drafts survive a session expiry or leaving the page (browser Back) in
 * page memory only, for the SAME account and record; explicit sign-out or a
 * different account clears them. Nothing is written to storage.
 */
import { isDailyError, type DailyError } from '../daily/backend';
import type { AuthorizedRunner } from '../publishing/editor';
import { copyBody, copyDiffers, newCopyKey, normaliseCopyText, validateCopy, type CopyDraft, type CopyInput, type CopyKind, type CopyPort, type CopyRecord, type CopyValidation, type PublicationInput, isCopyId, isCopyKind } from './copy';

export type CopyPhase = 'idle' | 'saving' | 'saved' | 'failed' | 'uncertain' | 'conflict';

export type CopyEditorState =
  | { s: 'loading' }
  | { s: 'signedOut'; reason: 'none' | 'expired' }
  | { s: 'denied' }
  | { s: 'missing' }
  | { s: 'unavailable'; message: string }
  | {
      s: 'ready';
      /** The server version the draft is based on (its revision is the save's base_revision). */
      record: CopyRecord;
      draft: CopyDraft;
      phase: CopyPhase;
      /** In `conflict`: the newest server version. */
      latest: CopyRecord | null;
      /** In `conflict`: staff confirmed they compared the draft with `latest`. */
      reviewed: boolean;
      /** In `conflict`: the fields staff changed (the others now show the latest text). */
      edited: (keyof CopyDraft)[];
      /** Request kept for an exact retry (failed / uncertain). */
      pending: SaveRequest | null;
      message: string | null;
      saved: CopyRecord | null;
      attempts: number;
      /** The draft was restored from earlier in this tab. */
      restored: boolean;
      /** Show field errors (after a save attempt with invalid fields). */
      showErrors: boolean;
    };

export type CopyReady = Extract<CopyEditorState, { s: 'ready' }>;
type SaveRequest = { key: string; body: CopyInput | PublicationInput };

export interface CopyStashEntry {
  owner: string;
  base: CopyRecord;
  draft: CopyDraft;
  needsReview?: boolean;
}

/** Page-memory drafts by `${kind}:${id}` (outlives one editor mount). */
export interface CopyDraftStash {
  entries: Map<string, CopyStashEntry>;
}

export const createCopyDraftStash = (): CopyDraftStash => ({ entries: new Map() });

type Listener = (s: CopyEditorState) => void;

/**
 * Conflict merge: fields staff edited (relative to the version they started
 * from) keep the staff text; fields they did not touch take the latest saved
 * text, so another editor's change to the other field is not overwritten.
 */
type EditableCopy = Pick<CopyRecord, 'title' | 'description' | 'category'>;

function draftFromCopy(copy: EditableCopy): CopyDraft {
  return { title: copy.title, description: copy.description, ...(copy.category ? { category: copy.category } : {}) };
}

export function mergeOntoLatest(base: EditableCopy, draft: CopyDraft, latest: EditableCopy): { draft: CopyDraft; edited: (keyof CopyDraft)[] } {
  const edited = (['title', 'description'] as const).filter((k) => normaliseCopyText(draft[k]) !== base[k]);
  const categoryEdited = draft.category !== undefined && draft.category !== (base.category ?? null);
  return {
    draft: {
      ...draftFromCopy(latest),
      title: edited.includes('title') ? draft.title : latest.title,
      description: edited.includes('description') ? draft.description : latest.description,
      ...(categoryEdited ? { category: draft.category } : {}),
    },
    edited: categoryEdited ? [...edited, 'category'] : edited,
  };
}

export class CopyEditorController {
  private st: CopyEditorState = { s: 'loading' };
  private listeners = new Set<Listener>();
  private loadGen = 0;
  /** Requests sent (evidence): key + body + outcome. Text is synthetic in previews. */
  readonly log: { key: string; body: CopyInput; outcome: string }[] = [];

  constructor(
    private readonly port: CopyPort,
    private readonly session: AuthorizedRunner,
    readonly kind: CopyKind,
    readonly id: string,
    private readonly opts: {
      stash?: CopyDraftStash;
      /** Account id of the current/last session. */
      owner?: () => string | null;
      newKey?: () => string;
      onSaved?: (r: CopyRecord) => void;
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

  private set(next: CopyEditorState) {
    this.st = next;
    for (const fn of this.listeners) fn(next);
  }

  private patch(p: Partial<CopyReady>) {
    if (this.st.s !== 'ready') return;
    this.set({ ...this.st, ...p });
  }

  private get stashKey() {
    return `${this.kind}:${this.id}`;
  }

  /** The version unsaved edits are measured against (latest during a conflict). */
  get comparisonBase(): CopyRecord | null {
    return this.st.s === 'ready' ? (this.st.latest ?? this.st.record) : null;
  }

  get dirty(): boolean {
    const base = this.comparisonBase;
    return this.st.s === 'ready' && !!base && copyDiffers(base, this.st.draft);
  }

  get validation(): CopyValidation | null {
    return this.st.s === 'ready' ? validateCopy(this.st.draft) : null;
  }

  /** Protected GET. Call when the page opens and whenever the session changes. */
  async load(signedIn: boolean, expired = false): Promise<void> {
    const gen = ++this.loadGen;
    if (!signedIn) {
      this.keepDraft();
      this.set({ s: 'signedOut', reason: expired ? 'expired' : 'none' });
      return;
    }
    if (!isCopyKind(this.kind) || !isCopyId(this.id)) {
      this.set({ s: 'missing' });
      return;
    }
    if (this.st.s !== 'ready') this.set({ s: 'loading' });
    try {
      const r = await this.session.authorized((t) => this.port.get(t, this.kind, this.id));
      if (gen !== this.loadGen) return;
      this.open(r);
    } catch (e) {
      if (gen !== this.loadGen) return;
      this.failLoad(e);
    }
  }

  /** Explicit sign-out: forget every kept draft (account-specific state). */
  forgetAll() {
    this.opts.stash?.entries.clear();
    this.loadGen += 1;
    this.set({ s: 'signedOut', reason: 'none' });
  }

  private open(r: CopyRecord) {
    const owner = this.opts.owner?.() ?? null;
    const kept = this.opts.stash?.entries.get(this.stashKey) ?? null;
    if (kept && owner && kept.owner !== owner) this.opts.stash?.entries.delete(this.stashKey);
    const mine = kept && owner && kept.owner === owner ? kept : null;
    const fresh = draftFromCopy(r);
    const base: Omit<CopyReady, 'record' | 'draft' | 'phase' | 'latest' | 'message' | 'restored'> = {
      s: 'ready',
      reviewed: false,
      edited: [],
      pending: null,
      saved: null,
      attempts: 0,
      showErrors: false,
    };
    if (mine && copyDiffers(mine.base, mine.draft)) {
      if (mine.base.revision === r.revision && !mine.needsReview) {
        this.set({ ...base, record: r, draft: { ...mine.draft }, phase: 'idle', latest: null, message: null, restored: true });
      } else {
        // The record changed since the draft was written: same review as a save conflict.
        const m = mergeOntoLatest(mine.base, mine.draft, r);
        this.set({
          ...base,
          record: mine.base,
          draft: m.draft,
          edited: m.edited,
          phase: 'conflict',
          latest: r,
          restored: true,
          message: `Compare your restored draft with revision ${r.revision} before saving.`,
        });
      }
      return;
    }
    if (mine) this.opts.stash?.entries.delete(this.stashKey);
    this.set({ ...base, record: r, draft: fresh, phase: 'idle', latest: null, message: null, restored: false });
  }

  setField<K extends keyof CopyDraft>(field: K, value: CopyDraft[K]) {
    if (this.st.s !== 'ready' || this.st.phase === 'saving') return;
    if (this.st.pending && 'status' in this.st.pending.body) return;
    if (this.st.draft[field] === value) return;
    const latest = this.st.latest;
    const draft = { ...this.st.draft, [field]: value };
    // A changed body needs a new key: drop the kept exact-retry request.
    this.patch({
      draft,
      ...(latest && {
        reviewed: false,
        edited: mergeOntoLatest(latest, draft, latest).edited,
      }),
      pending: null,
      phase: latest ? 'conflict' : 'idle',
      message: latest ? this.st.message : null,
      saved: null,
    });
  }

  /** Save changes: new key, the draft's base revision. */
  async save(): Promise<'sent' | 'invalid' | 'unchanged' | 'busy'> {
    if (this.st.s !== 'ready' || this.st.phase === 'saving' || this.st.phase === 'conflict') return 'busy';
    if (this.st.pending) {
      if ('status' in this.st.pending.body) return 'busy';
      await this.retry();
      return 'sent';
    }
    const v = validateCopy(this.st.draft);
    if (!v.ok) {
      this.patch({ showErrors: true, message: null });
      return 'invalid';
    }
    if (!copyDiffers(this.st.record, this.st.draft)) {
      this.patch({ showErrors: false, phase: 'idle', pending: null, message: 'No changes to save.' });
      return 'unchanged';
    }
    const { revision, category } = this.st.record;
    await this.send({ key: (this.opts.newKey ?? newCopyKey)(), body: copyBody(revision, this.st.draft, category) });
    return 'sent';
  }

  async changePublication(revision: number, status: CopyRecord['status']): Promise<void> {
    const state = this.st;
    if (state.s !== 'ready' || state.pending || state.latest || this.dirty ||
        state.record.revision !== revision || state.record.status === status) return;
    await this.send({ key: (this.opts.newKey ?? newCopyKey)(), body: { base_revision: revision, status } });
  }

  /** Retry the kept request: exact same body and key. */
  async retry(): Promise<void> {
    if (this.st.s !== 'ready' || !this.st.pending || this.st.phase === 'saving') return;
    await this.send(this.st.pending);
  }

  setReviewed(v: boolean) {
    if (this.st.s === 'ready' && this.st.phase === 'conflict') this.patch({ reviewed: v });
  }

  /** After reviewing a conflict: save the draft on the latest revision with a new key. */
  async saveOverLatest(): Promise<'sent' | 'invalid' | 'unchanged' | 'busy'> {
    if (this.st.s !== 'ready' || this.st.phase !== 'conflict' || !this.st.latest || !this.st.reviewed) return 'busy';
    if (!validateCopy(this.st.draft).ok) {
      this.patch({ showErrors: true });
      return 'invalid';
    }
    const latest = this.st.latest;
    this.patch({ record: latest, latest: null, reviewed: false, edited: [], phase: 'idle', message: null, pending: null, restored: false });
    if (!copyDiffers(latest, (this.st as CopyReady).draft)) {
      this.patch({ message: `Revision ${latest.revision} already matches your draft. Nothing to save.` });
      this.opts.stash?.entries.delete(this.stashKey);
      return 'unchanged';
    }
    return this.save();
  }

  /** Conflict: replace the draft with the latest version. */
  useLatest() {
    if (this.st.s !== 'ready' || this.st.phase !== 'conflict' || !this.st.latest) return;
    const latest = this.st.latest;
    this.opts.stash?.entries.delete(this.stashKey);
    this.patch({
      record: latest,
      draft: draftFromCopy(latest),
      latest: null,
      reviewed: false,
      edited: [],
      phase: 'idle',
      pending: null,
      restored: false,
      showErrors: false,
      message: `Showing revision ${latest.revision}. Your draft was discarded.`,
    });
  }

  /** Discard unsaved edits (explicit). */
  discard() {
    if (this.st.s !== 'ready' || this.st.phase === 'saving') return;
    const base = this.st.latest ?? this.st.record;
    this.opts.stash?.entries.delete(this.stashKey);
    this.patch({
      record: base,
      draft: draftFromCopy(base),
      latest: null,
      reviewed: false,
      edited: [],
      phase: 'idle',
      pending: null,
      restored: false,
      showErrors: false,
      message: 'Unsaved edits discarded.',
    });
  }

  /** Keep a dirty draft in page memory (leaving the page, session expiry). */
  keepDraft() {
    if (this.st.s !== 'ready' || !this.opts.stash) return;
    const owner = this.opts.owner?.() ?? null;
    if (!owner) return;
    if (this.dirty) this.opts.stash.entries.set(this.stashKey, {
      owner, base: this.st.latest ?? this.st.record, draft: { ...this.st.draft },
      needsReview: this.st.phase === 'conflict',
    });
    else this.opts.stash.entries.delete(this.stashKey);
  }

  /** Leaving after an explicit Discard: drop any kept draft for this record. */
  dropDraft() {
    this.opts.stash?.entries.delete(this.stashKey);
  }

  leave(discarded: boolean) {
    if (this.opts.owner?.()) {
      if (discarded) this.dropDraft();
      else this.keepDraft();
    }
    this.loadGen += 1;
  }

  private async send(req: SaveRequest) {
    if (this.st.s !== 'ready') return;
    const gen = this.loadGen;
    this.patch({ phase: 'saving', message: null, pending: req, attempts: this.st.attempts + 1, showErrors: false });
    const { body, key } = req;
    try {
      const r = await this.session.authorized((t) => 'status' in body
        ? this.port.publish(t, this.kind, this.id, body, key)
        : this.port.save(t, this.kind, this.id, body, key));
      if (!('status' in body)) this.log.push({ key, body, outcome: `ok r${r.revision}` });
      if (gen !== this.loadGen || this.st.s !== 'ready') return;
      this.opts.stash?.entries.delete(this.stashKey);
      const message = 'status' in body
        ? r.status === 'published' ? 'Published to the storefront.'
          : r.status === 'archived' ? 'Archived.'
          : this.st.record.status === 'archived' ? 'Restored as unpublished.' : 'Hidden from the storefront.'
        : null;
      this.patch({ record: r, draft: draftFromCopy(r), phase: 'saved', saved: r, pending: null, latest: null, reviewed: false, edited: [], restored: false, message });
      this.opts.onSaved?.(r);
    } catch (e) {
      if (!('status' in body)) this.log.push({ key, body, outcome: isDailyError(e) ? `${e.status || e.kind} ${e.code}` : 'error' });
      if (gen === this.loadGen) await this.failSave(e);
    }
  }

  private failLoad(e: unknown) {
    const err: DailyError | null = isDailyError(e) ? e : null;
    if (err && (err.kind === 'unauthorized' || err.kind === 'session_expired')) {
      this.keepDraft();
      this.set({ s: 'signedOut', reason: err.kind === 'session_expired' ? 'expired' : 'none' });
    } else if (err?.status === 403) {
      this.opts.stash?.entries.delete(this.stashKey);
      this.set({ s: 'denied' });
    } else if (err && (err.kind === 'not_found' || err.kind === 'validation')) {
      this.opts.stash?.entries.delete(this.stashKey);
      this.set({ s: 'missing' });
    } else {
      this.set({ s: 'unavailable', message: err?.kind === 'network' ? 'No connection to the catalogue service.' : 'The catalogue service is temporarily unavailable.' });
    }
  }

  private async latestOrFail(): Promise<CopyRecord | null> {
    const gen = this.loadGen;
    try {
      const latest = await this.session.authorized((t) => this.port.get(t, this.kind, this.id));
      return gen === this.loadGen ? latest : null;
    } catch (e2) {
      if (gen !== this.loadGen) return null;
      if (isDailyError(e2) && (e2.status === 403 || e2.status === 404 || e2.kind === 'unauthorized' || e2.kind === 'session_expired')) {
        await this.failSave(e2);
        return null;
      }
      this.patch({ phase: 'failed', pending: null, message: 'The saved version changed and the latest one couldn’t be loaded. Your draft is kept. Reload to review it.' });
      return null;
    }
  }

  private async failSave(e: unknown) {
    const err: DailyError | null = isDailyError(e) ? e : null;
    if (this.st.s !== 'ready') return;
    if (err && (err.kind === 'unauthorized' || err.kind === 'session_expired')) {
      this.keepDraft();
      this.loadGen += 1;
      this.set({ s: 'signedOut', reason: err.kind === 'session_expired' ? 'expired' : 'none' });
      return;
    }
    if (err?.status === 403) {
      this.opts.stash?.entries.delete(this.stashKey);
      this.set({ s: 'denied' });
      return;
    }
    if (err?.kind === 'not_found') {
      this.opts.stash?.entries.delete(this.stashKey);
      this.set({ s: 'missing' });
      return;
    }
    if (this.st.pending && 'status' in this.st.pending.body) {
      if (err?.kind === 'conflict' || err?.kind === 'validation') {
        const latest = await this.latestOrFail();
        if (latest) {
          this.open(latest);
          this.patch({ phase: 'failed', message: 'Publication didn’t change. Review the current record before trying again.' });
        }
      } else {
        this.patch({ phase: 'uncertain', message: 'The publication change couldn’t be confirmed. Retry to check the same request.' });
      }
      return;
    }
    if (err?.code === 'REVISION_CONFLICT') {
      const latest = await this.latestOrFail();
      if (!latest || this.st.s !== 'ready') return;
      const m = mergeOntoLatest(this.st.record, this.st.draft, latest);
      this.patch({
        phase: 'conflict',
        latest,
        draft: m.draft,
        edited: m.edited,
        reviewed: false,
        pending: null,
        message: `Someone saved revision ${latest.revision} while you were editing. Your draft is kept. Compare the two before saving.`,
      });
      return;
    }
    if (err?.code === 'IDEMPOTENCY_CONFLICT') {
      const latest = await this.latestOrFail();
      if (!latest || this.st.s !== 'ready') return;
      if (latest.revision !== this.st.record.revision) {
        const m = mergeOntoLatest(this.st.record, this.st.draft, latest);
        this.patch({ phase: 'conflict', latest, draft: m.draft, edited: m.edited, reviewed: false, pending: null, message: `The saved version is now revision ${latest.revision}. Your draft is kept. Compare the two before saving.` });
      } else {
        this.patch({ record: latest, phase: 'failed', pending: null, message: 'That save couldn’t be repeated. Your draft is kept. Choose Save changes to send it as a new save.' });
      }
      return;
    }
    if (err?.kind === 'validation') {
      this.patch({ phase: 'failed', pending: null, message: 'The catalogue service didn’t accept this text. Check the title and description lengths and try again.' });
      return;
    }
    if (err?.kind === 'network' || err?.code === 'MALFORMED_RESPONSE') {
      this.patch({ phase: 'uncertain', message: 'No confirmation arrived, so this save may or may not have gone through. Retry sends the same save, so it can’t be applied twice.' });
      return;
    }
    this.patch({ phase: 'failed', message: 'Couldn’t save right now. Your draft is kept. Retry sends the same save.' });
  }
}
