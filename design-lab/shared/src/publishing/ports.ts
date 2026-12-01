/**
 * Visibility publication ports (Relay 13) and the connected adapter.
 *
 * Public read: no Authorization header, cacheable public content only.
 * Admin read/publish: bearer token from the existing SessionManager
 * (`manager.authorized`). Tokens only ever go in the Authorization header;
 * they are never stored, logged or put in a URL by this code.
 *
 * Errors use DailyError so the editor shares the cart/checkout mapping:
 *   401 unauthorized · 403 (kind consent_required, status 403) no publisher
 *   permission · 409 REVISION_CONFLICT / IDEMPOTENCY_CONFLICT · 422 invalid
 *   body or key · network = no response (lost acknowledgement) ·
 *   unavailable = 5xx or a 200 whose body failed validation.
 */
/// <reference lib="dom" />
import type { BackendMode } from '../daily/backend';
import { DailyError } from '../daily/backend';
import { createApiCaller } from '../daily/http';
import { parseVisibilityResponse, type PublishedVisibility, type VisibilityPublishBody } from './visibility';

export type VisibilityReadFailure = 'network' | 'unavailable' | 'malformed' | 'aborted';

export class VisibilityReadError extends Error {
  readonly kind: VisibilityReadFailure;
  constructor(kind: VisibilityReadFailure, message: string) {
    super(message);
    this.name = 'VisibilityReadError';
    this.kind = kind;
  }
}

export interface VisibilityPublicPort {
  readonly mode: BackendMode;
  /** Non-secret target, also used to scope the Android cache. */
  readonly scope: string;
  read(signal?: AbortSignal): Promise<PublishedVisibility & { catalogueRevision?: number }>;
}

export interface VisibilityAdminPort {
  readonly mode: BackendMode;
  readonly label: string;
  /** Protected GET. 401/403 establish that this account has no publishing access. */
  get(accessToken: string): Promise<PublishedVisibility>;
  /** Atomic publish of both switches. Retry an uncertain save with the SAME body and key. */
  publish(accessToken: string, body: VisibilityPublishBody, idempotencyKey: string): Promise<PublishedVisibility>;
}

export const PUBLIC_VISIBILITY_PATH = '/v1/app/layouts/catalogue-visibility';
export const ADMIN_VISIBILITY_PATH = '/v1/admin/content/layouts/catalogue-visibility';

const trim = (u: string) => u.replace(/\/+$/, '');

export function createHttpVisibility(cfg: { apiBase: string; fetch?: typeof fetch; timeoutMs?: number }): {
  public: VisibilityPublicPort;
  admin: VisibilityAdminPort;
} {
  const base = trim(cfg.apiBase);
  const doFetch = cfg.fetch ?? ((...a: Parameters<typeof fetch>) => fetch(...a));
  const timeoutMs = cfg.timeoutMs ?? 10000;
  const { call } = createApiCaller({ apiBase: base, fetch: cfg.fetch, timeoutMs: cfg.timeoutMs ?? 15000 });
  const label = (() => {
    try {
      return new URL(base).host;
    } catch {
      return base;
    }
  })();

  async function adminCall(token: string, method: 'GET' | 'PUT', body?: VisibilityPublishBody, key?: string): Promise<PublishedVisibility> {
    let json: unknown;
    try {
      json = await call<unknown>(token, method, ADMIN_VISIBILITY_PATH, body ? { body, key } : {});
    } catch (e) {
      if (e instanceof DailyError) throw e;
      // 2xx with a non-JSON body: the outcome of a save is uncertain.
      throw new DailyError('unavailable', 'Unexpected response from the publishing service.', 200, 'MALFORMED_RESPONSE');
    }
    const v = parseVisibilityResponse(json);
    if (!v) throw new DailyError('unavailable', 'Unexpected response from the publishing service.', 200, 'MALFORMED_RESPONSE');
    return v;
  }

  return {
    public: {
      mode: 'connected',
      scope: base,
      async read(signal) {
        const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const onAbort = () => ctrl?.abort();
        signal?.addEventListener('abort', onAbort);
        const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
        let res: Response;
        try {
          res = await doFetch(base + PUBLIC_VISIBILITY_PATH, { headers: { Accept: 'application/json' }, signal: ctrl?.signal, cache: 'no-store' });
        } catch {
          throw new VisibilityReadError(signal?.aborted ? 'aborted' : 'network', 'Couldn’t reach the publishing service.');
        } finally {
          if (timer) clearTimeout(timer);
          signal?.removeEventListener('abort', onAbort);
        }
        if (!res.ok) throw new VisibilityReadError('unavailable', 'Published settings are temporarily unavailable.');
        let json: unknown;
        try {
          json = await res.json();
        } catch {
          throw new VisibilityReadError('malformed', 'Unexpected published settings response.');
        }
        const v = parseVisibilityResponse(json);
        if (!v) throw new VisibilityReadError('malformed', 'Unexpected published settings response.');
        const catalogueRevision = Number(res.headers.get('X-Catalogue-Revision'));
        return Number.isSafeInteger(catalogueRevision) && catalogueRevision > 0 ? { ...v, catalogueRevision } : v;
      },
    },
    admin: {
      mode: 'connected',
      label,
      get: (t) => adminCall(t, 'GET'),
      publish: (t, body, key) => adminCall(t, 'PUT', body, key),
    },
  };
}
