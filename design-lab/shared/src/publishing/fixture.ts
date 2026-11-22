/**
 * SYNTHETIC visibility publication fixture (Relay 13).
 *
 * An in-memory stand-in for Codex's publishing service, used only when the
 * client is not configured for the connected API (fixture previews and the
 * harness). It mirrors the contract's observable rules:
 *   - only accounts the SERVICE lists as publishers may read the editor or
 *     publish (the client never decides this);
 *   - one immutable revision per publish, with an audit entry
 *     (actor, before, after, time);
 *   - base_revision must equal the current revision (REVISION_CONFLICT);
 *   - an Idempotency-Key replays its original response for the same body and
 *     is rejected for a different body (IDEMPOTENCY_CONFLICT).
 * Reviewer faults are one-shot so a retry can succeed.
 *
 * Not connected to any account or database. UI labels it as synthetic.
 */
import { DailyError } from '../daily/backend';
import type { VisibilityAdminPort, VisibilityPublicPort } from './ports';
import { VisibilityReadError } from './ports';
import {
  PUBLISH_KEY_PATTERN,
  parseHiddenSettings,
  type HiddenSettings,
  type PublishedVisibility,
  type VisibilityPublishBody,
} from './visibility';

export type VisibilityReadFault = 'none' | 'offline' | 'malformed' | 'unavailable';
export type VisibilityPublishFault = 'none' | 'fail' | 'lost' | 'conflict';

export interface VisibilityAuditEntry {
  revision: number;
  actor: string;
  before: HiddenSettings | null;
  after: HiddenSettings;
  at: string;
}

export interface VisibilityFixture {
  public: VisibilityPublicPort;
  admin: VisibilityAdminPort;
  controls: { readFault: VisibilityReadFault; publishFault: VisibilityPublishFault; latency: number };
  audit: VisibilityAuditEntry[];
  stats: { publicReads: number; adminReads: number; publishReceived: number; publishCommitted: number; publishReplayed: number };
  current(): PublishedVisibility;
}

export function createVisibilityFixture(opts: {
  /** Service-side identity: access token → user id (throws 401 when invalid). */
  userIdFor: (accessToken: string) => string;
  /** Service-side grant list. */
  publishers: readonly string[];
  latency?: number;
}): VisibilityFixture {
  const controls = { readFault: 'none' as VisibilityReadFault, publishFault: 'none' as VisibilityPublishFault, latency: opts.latency ?? 250 };
  const stats = { publicReads: 0, adminReads: 0, publishReceived: 0, publishCommitted: 0, publishReplayed: 0 };
  const audit: VisibilityAuditEntry[] = [];
  const receipts = new Map<string, { hash: string; response: PublishedVisibility }>();
  // Initial published values show both descriptions (matches the migration seed).
  let cur: PublishedVisibility = { revision: 1, publishedAt: new Date(Date.now() - 86400000).toISOString(), hidden: { 'test.description': false, 'product.description': false } };
  audit.push({ revision: 1, actor: 'seed', before: null, after: { ...cur.hidden }, at: cur.publishedAt });

  const wait = () => new Promise((r) => setTimeout(r, controls.latency));
  const copy = (v: PublishedVisibility): PublishedVisibility => ({ ...v, hidden: { ...v.hidden } });

  function authorize(token: string): string {
    let uid: string;
    try {
      uid = opts.userIdFor(token);
    } catch {
      throw new DailyError('unauthorized', 'Sign in to continue.', 401, 'UNAUTHORIZED');
    }
    if (!opts.publishers.includes(uid)) throw new DailyError('consent_required', 'Publishing permission required.', 403, 'FORBIDDEN');
    return uid;
  }

  function commit(actor: string, hidden: HiddenSettings): PublishedVisibility {
    const before = { ...cur.hidden };
    cur = { revision: cur.revision + 1, publishedAt: new Date().toISOString(), hidden: { ...hidden } };
    audit.push({ revision: cur.revision, actor, before, after: { ...hidden }, at: cur.publishedAt });
    stats.publishCommitted += 1;
    return copy(cur);
  }

  return {
    controls,
    audit,
    stats,
    current: () => copy(cur),
    public: {
      mode: 'fixture',
      scope: 'synthetic-visibility-fixture',
      async read(signal) {
        stats.publicReads += 1;
        await wait();
        if (signal?.aborted) throw new VisibilityReadError('aborted', 'Read cancelled.');
        if (controls.readFault === 'offline') throw new VisibilityReadError('network', 'Couldn’t reach the publishing service.');
        if (controls.readFault === 'unavailable') throw new VisibilityReadError('unavailable', 'Published settings are temporarily unavailable.');
        if (controls.readFault === 'malformed') throw new VisibilityReadError('malformed', 'Unexpected published settings response.');
        return copy(cur);
      },
    },
    admin: {
      mode: 'fixture',
      label: 'synthetic publishing fixture',
      async get(token) {
        stats.adminReads += 1;
        await wait();
        authorize(token);
        return copy(cur);
      },
      async publish(token, body: VisibilityPublishBody, key) {
        stats.publishReceived += 1;
        await wait();
        const actor = authorize(token);
        if (!PUBLISH_KEY_PATTERN.test(key)) throw new DailyError('validation', 'Invalid idempotency key.', 422, 'VALIDATION_FAILED');
        const hidden = parseHiddenSettings(body?.hidden);
        if (!hidden || !Number.isInteger(body?.base_revision) || body.base_revision < 1) {
          throw new DailyError('validation', 'Invalid visibility settings.', 422, 'VALIDATION_FAILED');
        }
        const hash = JSON.stringify({ b: body.base_revision, h: hidden });
        const rk = `${actor}:${key}`;
        const prior = receipts.get(rk);
        if (prior) {
          if (prior.hash !== hash) throw new DailyError('conflict', 'That save key was already used with different settings.', 409, 'IDEMPOTENCY_CONFLICT');
          stats.publishReplayed += 1;
          return copy(prior.response);
        }
        const fault = controls.publishFault;
        controls.publishFault = 'none';
        if (fault === 'fail') throw new DailyError('unavailable', 'Request temporarily unavailable.', 503, 'UNAVAILABLE');
        if (fault === 'conflict') {
          // Another editor publishes first: flips product.description.
          commit('another-editor', { ...cur.hidden, 'product.description': !cur.hidden['product.description'] });
        }
        if (body.base_revision !== cur.revision) {
          throw new DailyError('conflict', 'The published settings changed. Review the latest values.', 409, 'REVISION_CONFLICT');
        }
        const res = commit(actor, hidden);
        receipts.set(rk, { hash, response: res });
        if (fault === 'lost') throw new DailyError('network', 'No connection to the service.');
        return copy(res);
      },
    },
  };
}
