/**
 * Cart port (Relay 09). Screens never call fetch: the CartController talks to
 * a CartBackend — the connected sandbox-cart adapter or the in-memory
 * fixture. Errors are DailyError, the same mapping as the daily pilot, so
 * 401 refresh, 409 conflict and 422 handling are shared.
 */
import type { BackendMode } from '../daily/backend';
import type { Cart, CartLineInput } from './types';

export interface CartBackend {
  readonly mode: BackendMode;
  readonly label: string;
  /** POST /v1/carts — open or resume this account's single cart. */
  open(accessToken: string, idempotencyKey: string): Promise<Cart>;
  /** GET /v1/carts/{id} */
  get(accessToken: string, cartId: string): Promise<Cart>;
  /** PUT /v1/carts/{id}/items/{line_id} — add or set the final quantity. */
  putLine(accessToken: string, cartId: string, lineId: string, input: CartLineInput, idempotencyKey: string): Promise<Cart>;
  /** DELETE /v1/carts/{id}/items/{line_id}?base_revision=N */
  removeLine(accessToken: string, cartId: string, lineId: string, baseRevision: number, idempotencyKey: string): Promise<Cart>;
}

/** RFC 4122 v4 UUID for new line ids (the API validates `z.uuid()`). */
export function newLineId(): string {
  const b = new Uint8Array(16);
  const c = (globalThis as { crypto?: { getRandomValues?: (a: Uint8Array) => Uint8Array; randomUUID?: () => string } }).crypto;
  if (c?.randomUUID) return c.randomUUID();
  if (c?.getRandomValues) c.getRandomValues(b);
  else for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256);
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
