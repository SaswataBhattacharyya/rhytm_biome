/** Connected sandbox checkout adapter (apps/api CartController quote + serviceability routes). */
import { createApiCaller } from '../daily/http';
import type { CheckoutBackend } from './backend';
import type { Address, Quote, Serviceability } from './types';

export function createHttpCheckout(cfg: { apiBase: string; fetch?: typeof fetch; timeoutMs?: number }): CheckoutBackend {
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
    addresses: {
      async list(token) {
        return (await call<{ data: Address[] }>(token, 'GET', '/v1/me/addresses')).data;
      },
      async save(token, draft, address, key) {
        const path = address ? `/v1/me/addresses/${address.id}` : '/v1/me/addresses';
        const body = address ? { ...draft, base_revision: address.revision } : draft;
        return (await call<{ data: Address }>(token, address ? 'PATCH' : 'POST', path, { body, key })).data;
      },
      async remove(token, address, key) {
        await call(token, 'DELETE', `/v1/me/addresses/${address.id}?base_revision=${address.revision}`, { key });
      },
    },
    async checkServiceability(t, postal_code, cart_id) {
      return (await call<{ data: Serviceability }>(t, 'POST', '/v1/serviceability/check', { body: { postal_code, cart_id } })).data;
    },
    async quote(t, cartId, input, key) {
      return (await call<{ data: Quote }>(t, 'POST', `/v1/carts/${encodeURIComponent(cartId)}/quote`, { body: input, key })).data;
    },
  };
}
