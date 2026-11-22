/**
 * Connected sandbox-cart adapter (apps/api CartController). Paths and shapes
 * follow the generated contract. Uses the shared ApiCaller, so the token
 * stays in the Authorization header and errors map like the daily routes:
 *   409 REVISION_CONFLICT / CART_LINE_CONFLICT → DailyError('conflict')
 *   422 ITEM_UNAVAILABLE                       → DailyError('validation')
 */
import { createApiCaller } from '../daily/http';
import type { CartBackend } from './backend';
import type { Cart } from './types';

export function createHttpCart(cfg: { apiBase: string; fetch?: typeof fetch; timeoutMs?: number }): CartBackend {
  const { base, call } = createApiCaller(cfg);
  const id = (v: string) => encodeURIComponent(v);
  return {
    mode: 'connected',
    label: (() => {
      try {
        return new URL(base).host;
      } catch {
        return base;
      }
    })(),
    async open(t, key) {
      return (await call<{ data: Cart }>(t, 'POST', '/v1/carts', { key })).data;
    },
    async get(t, cartId) {
      return (await call<{ data: Cart }>(t, 'GET', `/v1/carts/${id(cartId)}`)).data;
    },
    async putLine(t, cartId, lineId, input, key) {
      return (await call<{ data: Cart }>(t, 'PUT', `/v1/carts/${id(cartId)}/items/${id(lineId)}`, { body: input, key })).data;
    },
    async removeLine(t, cartId, lineId, baseRevision, key) {
      return (await call<{ data: Cart }>(t, 'DELETE', `/v1/carts/${id(cartId)}/items/${id(lineId)}?base_revision=${baseRevision}`, { key })).data;
    },
  };
}
