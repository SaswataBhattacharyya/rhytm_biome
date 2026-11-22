/**
 * The one unconfirmed order attempt per account (Relay 11).
 *
 * An attempt is saved BEFORE its request leaves the device and holds the
 * exact payload and idempotency key. If the response is lost, the app is
 * reloaded, or the session ends mid-request, "Check order status" resends
 * that same request: the server returns the order it already accepted (even
 * after the quote has expired) or a definite rejection, so a second order is
 * never created. The attempt is removed only on a confirmed order or a
 * definite rejection.
 *
 * Scope: keyed by account id and read back only for that account; another
 * account on the same device never sees it. It holds a quote id, key, total
 * and item titles — no credentials, tokens, address or health data. Web keeps
 * it in sessionStorage (this tab; survives a reload); Android keeps it in the
 * platform secure store when available, otherwise in memory.
 */
import { userKey, type SecureKV } from '../daily/backend';
import type { OrderInput } from './types';

export interface OrderAttempt {
  v: 1;
  userId: string;
  key: string;
  /** Exact request body; resent unchanged. */
  input: OrderInput;
  totalPaise: number;
  cartId: string;
  cartRevision: number;
  quoteExpiresAt: string;
  createdAt: number;
  /** Short item summary for the recovery prompt. */
  summary: string;
}

export interface AttemptStore {
  readonly persistent: boolean;
  load(userId: string): Promise<OrderAttempt | null>;
  save(attempt: OrderAttempt): Promise<void>;
  /** Remove the account's attempt, but only if it is still the one with this key. */
  clear(userId: string, key: string): Promise<void>;
}

/** Attempts older than this are dropped on load (the server keeps the order either way; history shows it). */
export const ATTEMPT_MAX_AGE_MS = 7 * 24 * 3600_000;
const KEY = (userId: string) => `rb.orderAttempt.v1.${userKey(userId)}`;

function parse(raw: string | null, userId: string, now: number): OrderAttempt | null {
  if (!raw) return null;
  try {
    const a = JSON.parse(raw) as OrderAttempt;
    if (a?.v !== 1 || a.userId !== userId || typeof a.key !== 'string' || !a.input?.quote_id || typeof a.input.quote_revision !== 'number') return null;
    if (a.input.payment_method !== 'online' || !(now - a.createdAt < ATTEMPT_MAX_AGE_MS)) return null;
    return a;
  } catch {
    return null;
  }
}

export function kvAttemptStore(kv: SecureKV, now: () => number = Date.now): AttemptStore {
  return {
    persistent: kv.persistent,
    async load(userId) {
      const a = parse(await kv.getItem(KEY(userId)).catch(() => null), userId, now());
      if (!a) await kv.deleteItem(KEY(userId)).catch(() => undefined);
      return a;
    },
    async save(a) {
      await kv.setItem(KEY(a.userId), JSON.stringify(a));
    },
    async clear(userId, key) {
      const cur = parse(await kv.getItem(KEY(userId)).catch(() => null), userId, now());
      if (!cur || cur.key === key) await kv.deleteItem(KEY(userId)).catch(() => undefined);
    },
  };
}

/** SecureKV view of the browser's sessionStorage (web). Falls back to "nothing persisted" when storage is blocked. */
export function webStorageKV(storage: Storage | null): SecureKV {
  return {
    persistent: !!storage,
    async getItem(k) {
      try {
        return storage?.getItem(k) ?? null;
      } catch {
        return null;
      }
    },
    async setItem(k, v) {
      try {
        storage?.setItem(k, v);
      } catch {
        /* quota or privacy mode: the attempt lives only in memory for this page */
      }
    },
    async deleteItem(k) {
      try {
        storage?.removeItem(k);
      } catch {
        /* ignore */
      }
    },
  };
}
