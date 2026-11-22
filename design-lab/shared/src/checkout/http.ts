/** Connected sandbox checkout adapter (apps/api CartController quote + serviceability routes). */
import { createApiCaller } from '../daily/http';
import type { CheckoutBackend } from './backend';
import type { Quote, Serviceability } from './types';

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
    async checkServiceability(t, postal_code, cart_id) {
      return (await call<{ data: Serviceability }>(t, 'POST', '/v1/serviceability/check', { body: { postal_code, cart_id } })).data;
    },
    async quote(t, cartId, input, key) {
      return (await call<{ data: Quote }>(t, 'POST', `/v1/carts/${encodeURIComponent(cartId)}/quote`, { body: input, key })).data;
    },
  };
}
