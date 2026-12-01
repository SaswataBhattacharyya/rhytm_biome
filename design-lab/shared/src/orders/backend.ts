/**
 * Sandbox orders port (Relay 11). The placement and history controllers talk
 * to an OrdersBackend — the connected adapter or the fixture — with the same
 * DailyError mapping as the cart and checkout:
 *   404 QUOTE_NOT_FOUND · 409 QUOTE_EXPIRED / QUOTE_REVISION_CONFLICT /
 *   REVISION_CONFLICT / IDEMPOTENCY_CONFLICT · 422 ITEM_UNAVAILABLE or validation · 404 for an
 *   order that is not in this account.
 */
import type { BackendMode } from '../daily/backend';
import type { Order, OrderInput, OrderPage } from './types';

export interface OrdersBackend {
  readonly mode: BackendMode;
  readonly label: string;
  /** POST /v1/orders { quote_id, quote_revision, payment_method } with Idempotency-Key → 201 { data: Order } */
  place(accessToken: string, input: OrderInput, idempotencyKey: string): Promise<Order>;
  /** GET /v1/orders?limit=&cursor= → { data: Order[], meta: { next_cursor } } */
  list(accessToken: string, page: { limit: number; cursor?: string | null }): Promise<OrderPage>;
  /** GET /v1/orders/{id} → { data: Order } (404 when not in this account) */
  get(accessToken: string, id: string): Promise<Order>;
}
