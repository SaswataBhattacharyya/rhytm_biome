/** Connected sandbox orders adapter (apps/api OrderController). */
import { createApiCaller } from '../daily/http';
import type { OrdersBackend } from './backend';
import type { Order } from './types';

export function createHttpOrders(cfg: { apiBase: string; fetch?: typeof fetch; timeoutMs?: number }): OrdersBackend {
  const { base, call } = createApiCaller(cfg);
  return {
    mode: 'connected',
    label: (() => {
      try {
        return new URL(base).host;
      } catch {
        return base;
      }
    })(),
    async place(t, input, key) {
      return (await call<{ data: Order }>(t, 'POST', '/v1/orders', { body: input, key })).data;
    },
    async list(t, { limit, cursor }) {
      const q = new URLSearchParams({ limit: String(limit) });
      if (cursor) q.set('cursor', cursor);
      const res = await call<{ data: Order[]; meta: { next_cursor: string | null } }>(t, 'GET', `/v1/orders?${q.toString()}`);
      return { data: res.data, next_cursor: res.meta?.next_cursor ?? null };
    },
    async get(t, id) {
      return (await call<{ data: Order }>(t, 'GET', `/v1/orders/${encodeURIComponent(id)}`)).data;
    },
  };
}
