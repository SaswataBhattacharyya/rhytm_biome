/**
 * Shared published-visibility refresher for web and Android (Relay 13).
 *
 * Triggers (wired by each platform):
 *   web     page load · window focus · tab visible · back online · 30 s while visible
 *   Android app launch · AppState active · 30 s while active
 * Rules:
 *   - at most ONE read in flight per client lifecycle; extra triggers join it;
 *   - a result is applied only if its revision is newer than the current one
 *     (older or equal results are ignored);
 *   - offline, aborted, malformed or failed reads keep the last valid revision;
 *   - the bounded recheck runs only while the client is active (stopped in the
 *     background) — a push signal is a later slice;
 *   - an optional cache (Android AsyncStorage) holds the last valid public
 *     revision, scoped to the configured API, and is validated on load.
 * Propagation is recorded as (time applied here) − (server published_at).
 */
import { VisibilityReadError, type VisibilityPublicPort } from './ports';
import { parseVisibilityResponse, publishedHiddenKeys, type PublishedVisibility } from './visibility';
import type { CatalogSectionKey } from '../catalog/visibility';

export type RefreshReason = 'launch' | 'load' | 'focus' | 'visible' | 'online' | 'interval' | 'foreground' | 'published' | 'manual';

export interface VisibilityCache {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}

export interface RefreshState {
  current: PublishedVisibility | null;
  catalogueRevision: number | null;
  /** Where `current` came from. */
  origin: 'none' | 'cache' | 'network';
  checking: boolean;
  /** Last read failed; `current` is the last valid revision. */
  stale: boolean;
  lastError: string | null;
  lastCheckAt: number | null;
  lastOkAt: number | null;
  /** Applied revisions with observed propagation (ms; may include clock skew). */
  applied: { revision: number; reason: RefreshReason; at: number; propagationMs: number | null }[];
  ignoredOlder: number;
  reads: number;
}

export const VISIBILITY_RECHECK_MS = 30000;

/** Scoped cache key: one entry per configured API. */
export function visibilityCacheKey(scope: string): string {
  let h = 0;
  for (let i = 0; i < scope.length; i++) h = (Math.imul(31, h) + scope.charCodeAt(i)) | 0;
  return `rb.visibility.v1.${(h >>> 0).toString(36)}`;
}

type Listener = (s: RefreshState) => void;

export class VisibilityRefresher {
  private st: RefreshState = {
    current: null,
    catalogueRevision: null,
    origin: 'none',
    checking: false,
    stale: false,
    lastError: null,
    lastCheckAt: null,
    lastOkAt: null,
    applied: [],
    ignoredOlder: 0,
    reads: 0,
  };
  private listeners = new Set<Listener>();
  private inflight: Promise<RefreshState> | null = null;
  private ctrl: AbortController | null = null;
  private timer: unknown = null;
  private active = false;
  private disposed = false;

  constructor(
    readonly port: VisibilityPublicPort,
    private readonly opts: {
      intervalMs?: number;
      cache?: VisibilityCache | null;
      now?: () => number;
      setInterval?: (fn: () => void, ms: number) => unknown;
      clearInterval?: (h: unknown) => void;
    } = {},
  ) {}

  get state() {
    return this.st;
  }

  get hiddenKeys(): CatalogSectionKey[] {
    return publishedHiddenKeys(this.st.current);
  }

  subscribe(fn: Listener) {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private now() {
    return (this.opts.now ?? Date.now)();
  }

  private set(patch: Partial<RefreshState>) {
    this.st = { ...this.st, ...patch };
    for (const fn of this.listeners) fn(this.st);
  }

  private get cacheKey() {
    return visibilityCacheKey(this.port.scope);
  }

  /** Load the scoped cache (if any), then read the published revision. */
  async start(reason: RefreshReason = 'launch'): Promise<RefreshState> {
    if (this.opts.cache && !this.st.current) {
      try {
        const raw = await this.opts.cache.getItem(this.cacheKey);
        const parsed = raw ? parseVisibilityResponse(JSON.parse(raw)) : null;
        if (parsed && !this.st.current) this.set({ current: parsed, origin: 'cache' });
      } catch {
        /* unreadable cache: ignore */
      }
    }
    return this.check(reason);
  }

  /** Read now unless a read is already in flight (then join it). */
  check(reason: RefreshReason): Promise<RefreshState> {
    if (this.disposed) return Promise.resolve(this.st);
    if (this.inflight) return this.inflight;
    this.ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    this.set({ checking: true, lastCheckAt: this.now(), reads: this.st.reads + 1 });
    const run = (async () => {
      try {
        const { catalogueRevision, ...v } = await this.port.read(this.ctrl?.signal);
        if (this.disposed) return this.st;
        const cur = this.st.current;
        const nextCatalogue = Math.max(catalogueRevision ?? 0, this.st.catalogueRevision ?? 0) || null;
        if (!cur || v.revision > cur.revision) {
          const at = this.now();
          const pub = Date.parse(v.publishedAt);
          const applied = [...this.st.applied, { revision: v.revision, reason, at, propagationMs: Number.isNaN(pub) ? null : Math.max(0, at - pub) }].slice(-20);
          this.set({ current: v, catalogueRevision: nextCatalogue, origin: 'network', stale: false, lastError: null, lastOkAt: at, applied });
          if (this.opts.cache) {
            const body = JSON.stringify({ data: { revision: v.revision, published_at: v.publishedAt, hidden: v.hidden } });
            this.opts.cache.setItem(this.cacheKey, body).catch(() => undefined);
          }
        } else {
          this.set({
            catalogueRevision: nextCatalogue,
            stale: false,
            lastError: null,
            lastOkAt: this.now(),
            origin: v.revision === cur.revision && this.st.origin === 'cache' ? 'network' : this.st.origin,
            ignoredOlder: v.revision < cur.revision ? this.st.ignoredOlder + 1 : this.st.ignoredOlder,
          });
        }
      } catch (e) {
        if (this.disposed) return this.st;
        const msg = e instanceof VisibilityReadError ? e.kind : 'unavailable';
        this.set({ stale: true, lastError: msg });
      } finally {
        this.inflight = null;
        this.ctrl = null;
        if (!this.disposed) this.set({ checking: false });
      }
      return this.st;
    })();
    this.inflight = run;
    return run;
  }

  /** Foreground/visible: start the bounded recheck and read now. Background: stop it. */
  setActive(active: boolean, reason: RefreshReason = 'foreground') {
    if (this.disposed || active === this.active) {
      if (active && !this.disposed) this.ensureTimer();
      return;
    }
    this.active = active;
    if (active) {
      this.ensureTimer();
      void this.check(reason);
    } else {
      this.stopTimer();
    }
  }

  get polling() {
    return this.timer !== null;
  }

  private ensureTimer() {
    if (this.timer !== null) return;
    const si = this.opts.setInterval ?? ((fn: () => void, ms: number) => setInterval(fn, ms));
    this.timer = si(() => {
      if (this.active) void this.check('interval');
    }, this.opts.intervalMs ?? VISIBILITY_RECHECK_MS);
  }

  private stopTimer() {
    if (this.timer === null) return;
    const ci = this.opts.clearInterval ?? ((h: unknown) => clearInterval(h as ReturnType<typeof setInterval>));
    ci(this.timer);
    this.timer = null;
  }

  dispose() {
    this.disposed = true;
    this.stopTimer();
    this.ctrl?.abort();
    this.listeners.clear();
  }
}
