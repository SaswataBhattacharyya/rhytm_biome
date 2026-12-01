/**
 * Checkout port (Relay 10). The CheckoutController talks to a
 * CheckoutBackend — the connected adapter or the fixture — with the same
 * DailyError mapping as the cart (409 REVISION_CONFLICT, 422 ITEM_UNAVAILABLE
 * / EMPTY_CART / VALIDATION_FAILED, 404 unknown cart or address).
 */
import type { BackendMode } from '../daily/backend';
import type { Address, AddressInput, Quote, QuoteInput, Serviceability } from './types';

export interface CheckoutBackend {
  readonly mode: BackendMode;
  readonly label: string;
  readonly addresses?: {
    list(token: string): Promise<Address[]>;
    save(token: string, draft: AddressInput, address: Address | null, key: string): Promise<Address>;
    remove(token: string, address: Address, key: string): Promise<void>;
  };
  /** POST /v1/serviceability/check { postal_code, cart_id } */
  checkServiceability(accessToken: string, postalCode: string, cartId: string): Promise<Serviceability>;
  /** POST /v1/carts/{id}/quote { delivery_address_id, currency, cart_revision } with Idempotency-Key */
  quote(accessToken: string, cartId: string, input: QuoteInput, idempotencyKey: string): Promise<Quote>;
}
