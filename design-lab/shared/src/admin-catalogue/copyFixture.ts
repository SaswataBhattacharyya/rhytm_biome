import { isInventoryStatus } from './inventory';
/**
 * SYNTHETIC catalogue copy adapter (Relay 16).
 *
 * Same contract as GET/PUT /v1/admin/catalogue/{kind}/{id}/copy:
 *   - publisher-only (decided by this service-side list, never the client);
 *   - PUT needs a valid Idempotency-Key and exactly { base_revision, title,
 *     description }; title 1–120 and description ≤1200 characters after the
 *     client trims (the service re-checks);
 *   - saves are serialized: a stale base_revision → 409 REVISION_CONFLICT;
 *   - the same key with the same body (same record) replays the original
 *     result, even after later saves; the same key with a different body or
 *     record → 409 IDEMPOTENCY_CONFLICT;
 *   - a save keeps status and every non-copy field; it appends an audit row.
 *
 * Records are the synthetic inventory rows (shared object, so a saved title
 * also shows in the inventory list) plus invented descriptions. Used only
 * when the client isn't configured for the connected API and never mixed
 * with connected data. Review controls: faults (503, dropped request, lost
 * acknowledgement after commit, malformed 2xx), latency, and `externalEdit`
 * to simulate another staff member saving first.
 */
import { DailyError } from '../daily/backend';
import { charCount, COPY_DESCRIPTION_MAX, COPY_REVISION_MAX, COPY_TITLE_MAX, isCopyKind, type CopyKind, type CopyPort, type CopyRecord } from './copy';
import type { InventoryItem, InventoryKind } from './inventory';

export type CopyFault = 'none' | 'fail' | 'network' | 'lost' | 'malformed';

interface StoredCopy {
  description: string;
  revision: number;
}

export interface CopyFixture extends CopyPort {
  controls: { fault: CopyFault; latency: number; latencyNext: number | null };
  stats: { gets: number; puts: number; committed: number; replayed: number; conflicts: number; idempotencyConflicts: number; rejected: number };
  audit: { kind: CopyKind; id: string; actor: string; before: CopyRecord; after: CopyRecord; key: string }[];
  /** Another staff member saves this record first (review control). */
  externalEdit(kind: CopyKind, id: string, patch: Partial<Pick<CopyRecord, 'title' | 'description'>>): CopyRecord | null;
  peek(kind: CopyKind, id: string): CopyRecord | null;
}

const KEY = /^[A-Za-z0-9._:-]{8,128}$/;

const DESCRIPTIONS: Record<string, string> = {
  'Gut microbiome test': 'A home stool sample for a look at your gut microbiome. Synthetic description for the Admin Hub preview.',
  'Skin microbiome test': 'A gentle skin swab, collected at home. Synthetic description for the Admin Hub preview.',
  'Sample storage pouch': 'An illustrative accessory for previewing product sizes. Synthetic description.',
};

export function createCopyFixture(opts: {
  rows: Record<InventoryKind, InventoryItem[]>;
  userIdFor: (accessToken: string) => string;
  publishers: readonly string[];
  latency?: number;
}): CopyFixture {
  const controls = { fault: 'none' as CopyFault, latency: opts.latency ?? 300, latencyNext: null as number | null };
  const stats = { gets: 0, puts: 0, committed: 0, replayed: 0, conflicts: 0, idempotencyConflicts: 0, rejected: 0 };
  const audit: CopyFixture['audit'] = [];
  const store = new Map<string, StoredCopy>();
  const receipts = new Map<string, { target: string; body: string; result: CopyRecord }>();
  const sk = (kind: CopyKind, id: string) => `${kind}:${id}`;

  const row = (kind: CopyKind, id: string) => opts.rows[kind as InventoryKind]?.find((r) => r.id === id) ?? null;
  const stored = (kind: CopyKind, id: string, r: InventoryItem): StoredCopy => {
    let s = store.get(sk(kind, id));
    if (!s) {
      // Unpublished rows start with an empty description so that case is visible.
      s = { description: DESCRIPTIONS[r.title] ?? (r.status === 'published' ? `${r.title}. Synthetic description for the Admin Hub preview.` : ''), revision: 1 };
      store.set(sk(kind, id), s);
    }
    return s;
  };
  const view = (kind: CopyKind, id: string): CopyRecord | null => {
    const r = row(kind, id);
    if (!r) return null;
    const s = stored(kind, id, r);
    return { id: r.id, title: r.title, description: s.description, status: r.status, revision: s.revision };
  };
  const commit = (kind: CopyKind, id: string, changes: Pick<CopyRecord, 'title' | 'description' | 'status'>, actor: string, key: string): CopyRecord => {
    const r = row(kind, id)!;
    const before = view(kind, id)!;
    const s = stored(kind, id, r);
    r.title = changes.title;
    s.description = changes.description;
    r.status = changes.status;
    s.revision += 1;
    const after = view(kind, id)!;
    audit.push({ kind, id, actor, before, after, key });
    return after;
  };

  async function gate(token: string) {
    const ms = controls.latencyNext ?? controls.latency;
    controls.latencyNext = null;
    await new Promise((r) => setTimeout(r, ms));
    let uid: string;
    try {
      uid = opts.userIdFor(token);
    } catch {
      throw new DailyError('unauthorized', 'Sign in to continue.', 401, 'UNAUTHORIZED');
    }
    if (!opts.publishers.includes(uid)) throw new DailyError('consent_required', 'Publishing permission required.', 403, 'FORBIDDEN');
    return uid;
  }

  const save: (...args: Parameters<CopyPort['save']> | Parameters<CopyPort['publish']>) => Promise<CopyRecord> =
    async (token, kind, id, body, key) => {
      stats.puts += 1;
      const uid = await gate(token);
      const fault = controls.fault;
      controls.fault = 'none';
      if (fault === 'network') throw new DailyError('network', 'No connection to the service.');
      if (fault === 'fail') throw new DailyError('unavailable', 'Request temporarily unavailable.', 503, 'UNAVAILABLE');
      const publication = body != null && 'status' in body;
      const baseOk = body != null && Number.isInteger(body.base_revision) && body.base_revision >= 1 && body.base_revision <= COPY_REVISION_MAX;
      const shapeOk = publication
        ? Object.keys(body).length === 2 && isInventoryStatus(body.status)
        : body != null && Object.keys(body).length === 3 && typeof body.title === 'string' && charCount(body.title) >= 1 &&
          charCount(body.title) <= COPY_TITLE_MAX && typeof body.description === 'string' && charCount(body.description) <= COPY_DESCRIPTION_MAX;
      if (!isCopyKind(kind) || !id || !KEY.test(key) || !baseOk || !shapeOk || (kind === 'kits' && !publication)) {
        stats.rejected += 1;
        throw new DailyError('validation', 'Invalid fields or save key.', 422, 'VALIDATION_FAILED');
      }
      const target = sk(kind, id);
      const canon = JSON.stringify(publication
        ? { base_revision: body.base_revision, status: body.status }
        : { base_revision: body.base_revision, title: body.title, description: body.description });
      const prior = receipts.get(`${uid}:${key}`);
      if (prior) {
        if (prior.target !== target || prior.body !== canon) {
          stats.idempotencyConflicts += 1;
          throw new DailyError('conflict', 'This key was used for a different save.', 409, 'IDEMPOTENCY_CONFLICT');
        }
        stats.replayed += 1;
        return { ...prior.result };
      }
      const cur = view(kind, id);
      if (!cur) throw new DailyError('not_found', 'Record not found.', 404, 'NOT_FOUND');
      if (body.base_revision !== cur.revision) {
        stats.conflicts += 1;
        throw new DailyError('conflict', 'The record changed. Review the latest version.', 409, 'REVISION_CONFLICT');
      }
      if (cur.status === 'archived' && (!publication || body.status === 'published')) {
        throw new DailyError('conflict', 'Restore this record before editing or publishing.', 409, 'CATALOGUE_ARCHIVED');
      }
      const changes = publication ? { ...cur, status: body.status } : { ...cur, title: body.title, description: body.description };
      const saved = publication && body.status === cur.status ? cur : commit(kind, id, changes, uid, key);
      stats.committed += 1;
      receipts.set(`${uid}:${key}`, { target, body: canon, result: { ...saved } });
      if (fault === 'lost') throw new DailyError('network', 'No connection to the service.');
      if (fault === 'malformed') throw new DailyError('unavailable', 'Unexpected response from the catalogue service.', 200, 'MALFORMED_RESPONSE');
      return { ...saved };
    };

  return {
    mode: 'fixture',
    label: 'synthetic catalogue copy',
    controls,
    stats,
    audit,
    peek: (kind, id) => view(kind, id),
    externalEdit(kind, id, patch) {
      const cur = view(kind, id);
      if (!cur) return null;
      return commit(kind, id, { ...cur, ...patch }, 'another-editor', 'external');
    },
    async get(token, kind, id) {
      stats.gets += 1;
      await gate(token);
      const fault = controls.fault === 'fail' || controls.fault === 'network' || controls.fault === 'malformed' ? controls.fault : 'none';
      if (fault !== 'none') controls.fault = 'none';
      if (fault === 'fail') throw new DailyError('unavailable', 'Request temporarily unavailable.', 503, 'UNAVAILABLE');
      if (fault === 'network') throw new DailyError('network', 'No connection to the service.');
      if (fault === 'malformed') throw new DailyError('unavailable', 'Unexpected response from the catalogue service.', 200, 'MALFORMED_RESPONSE');
      if (!isCopyKind(kind) || !id) throw new DailyError('validation', 'Invalid record kind or ID.', 422, 'VALIDATION_FAILED');
      const v = view(kind, id);
      if (!v) throw new DailyError('not_found', 'Record not found.', 404, 'NOT_FOUND');
      return v;
    },
    save,
    publish: save,
  };
}
