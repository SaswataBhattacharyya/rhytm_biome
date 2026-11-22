import type { components } from '../../../../packages/api-client/src/schema';

/** Generated contract types (packages/api-client, OpenAPI `Cart` / `CartLine`). */
export type Cart = components['schemas']['Cart'];
export type CartLine = components['schemas']['CartLine'];
export type CartLineInput = components['schemas']['CartLineInput'];
export type CartItemKind = CartLine['kind'];

/** What a detail page asks to add: a kit (`test`) or one selected product size (`sku`). */
export interface CartItemRef {
  kind: CartItemKind;
  /** Test id for kits; SKU id for products (never the product id). */
  subject_id: string;
  /** Display copy for pending rows and confirmation prompts only; the server's line copy wins. */
  title: string;
  option_label?: string;
}

export const MAX_LINE_QUANTITY = 10;
export const MAX_CART_LINES = 30;

/** Estimated line total in paise from the server's stored unit price. */
export const lineEstimate = (l: Pick<CartLine, 'unit_price_paise' | 'quantity'>) => l.unit_price_paise * l.quantity;
export const cartEstimate = (c: Pick<Cart, 'items'> | null) => (c ? c.items.reduce((n, l) => n + lineEstimate(l), 0) : 0);
export const cartCount = (c: Pick<Cart, 'items'> | null) => (c ? c.items.reduce((n, l) => n + l.quantity, 0) : 0);
export const findLine = (c: Pick<Cart, 'items'> | null, ref: Pick<CartItemRef, 'kind' | 'subject_id'>) =>
  c?.items.find((l) => l.kind === ref.kind && l.subject_id === ref.subject_id) ?? null;
