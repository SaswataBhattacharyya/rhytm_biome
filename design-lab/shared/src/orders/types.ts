import type { components } from '../../../../packages/api-client/src/schema';

/** Generated contract types (OpenAPI `Order`, `SandboxOrderLine`, `OrderInput`). */
export type Order = components['schemas']['Order'];
export type OrderLine = components['schemas']['SandboxOrderLine'];
export type OrderInput = components['schemas']['OrderInput'];
export type PaymentState = Order['payment_state'];

export interface OrderPage {
  data: Order[];
  next_cursor: string | null;
}

/** History page size. The API default is 25 (max 100); 10 keeps the list compact on a phone. */
export const ORDER_PAGE_SIZE = 10;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isOrderId = (v: unknown): v is string => typeof v === 'string' && UUID_RE.test(v);

/** Customer-facing wording for payment states in the sandbox order UI. */
export const PAYMENT_STATE_LABEL: Record<PaymentState, string> = {
  pending: 'Payment pending',
  authorized: 'Payment authorised',
  paid: 'Test payment confirmed',
  failed: 'Payment failed',
  cod_due: 'Cash on delivery due',
  cod_collected: 'Cash on delivery collected',
  cod_remitted: 'Cash on delivery remitted',
  partially_refunded: 'Partly refunded',
  refunded: 'Refunded',
};

/** Customer order tabs: what is still coming, what is finished, and returns/refunds. */
export type OrderGroup = 'current' | 'past' | 'returns';
export const ORDER_GROUPS: readonly { id: OrderGroup; label: string; empty: string }[] = [
  { id: 'current', label: 'On the way', empty: 'Nothing on the way right now.' },
  { id: 'past', label: 'Past orders', empty: 'No past orders yet.' },
  { id: 'returns', label: 'Returns & refunds', empty: 'No returns or refunds.' },
];
const FINISHED = /^(delivered|completed|cancelled|canceled|closed)$/;
export function orderGroup(o: Pick<Order, 'payment_state' | 'fulfillment_state'>): OrderGroup {
  const f = (o.fulfillment_state ?? '').toLowerCase();
  if (o.payment_state === 'refunded' || o.payment_state === 'partially_refunded' || /return|rto|refund/.test(f)) return 'returns';
  if (FINISHED.test(f) || o.payment_state === 'failed') return 'past';
  return 'current';
}

export function fulfillmentLabel(state: string): string {
  return state === 'sandbox_only' ? 'Sandbox only · nothing ships' : state.replace(/_/g, ' ');
}

/** "21 Nov 2026, 5:40 pm" in the device's time zone. */
export function formatOrderDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
}

export const orderItemCount = (o: Pick<Order, 'items'>) => o.items.reduce((n, l) => n + l.quantity, 0);

/** "Gut microbiome kit × 1" or "Gut microbiome kit and 2 more". */
export function orderSummary(o: Pick<Order, 'items'>): string {
  if (!o.items.length) return 'No items';
  const first = o.items[0];
  const label = `${first.title}${first.option_label ? ` · ${first.option_label}` : ''}`;
  return o.items.length === 1 ? `${label} × ${first.quantity}` : `${label} and ${o.items.length - 1} more`;
}

/** Retain the original order for navigation. Older lines without a recorded kind stay in Your orders. */
export function orderHistoryRows(orders: Order[], kitsOnly: boolean) {
  return orders.flatMap(order => {
    if (!kitsOnly) return [{ order, summary: orderSummary(order) }];
    const kits = order.items.filter(line => line.kind === 'test');
    if (!kits.length) return [];
    return [{ order, summary: kits.map(kit => `${kit.title} × ${kit.quantity}`).join(', ') }];
  });
}

/** Spoken order reference for screen readers: groups the characters so they are read out, not guessed at as a word. */
export function spokenOrderRef(ref: string): string {
  return ref.replace(/-/g, ' ').split('').join(' ').replace(/\s{3,}/g, ', ');
}
