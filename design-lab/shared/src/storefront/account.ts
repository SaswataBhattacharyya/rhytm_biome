/**
 * Signed-in Account landing (Dashboard), shared by web and Android (Relay 12,
 * plan 35 "Account dashboard").
 *
 * One next action, chosen from what the app already knows, then the account
 * sections. Sections without a connected service are listed with a clear
 * "not connected yet" label and still open a page with a working way back
 * to the Dashboard. Keys are stable for the later section registry.
 */
import type { OrderAttempt } from '../orders/attempts';
import type { Order } from '../orders/types';

export type NextActionKind = 'check-order' | 'view-order' | 'checkout' | 'book';

export interface NextAction {
  kind: NextActionKind;
  title: string;
  body: string;
  label: string;
  /** Web route; Android maps the same kinds to its own routes. */
  href: string;
}

/**
 * Priority: an unconfirmed order attempt (must be settled first) → items in
 * the cart → the most recent order → book a first kit.
 */
export function accountNextAction(input: { attempt: OrderAttempt | null; cartItems: number; latestOrder: Order | null }): NextAction {
  if (input.attempt) {
    return {
      kind: 'check-order',
      title: 'Check your last order',
      body: 'We didn’t confirm a sandbox order you started. Check it before placing another.',
      label: 'Check order status',
      href: '/checkout',
    };
  }
  if (input.cartItems > 0) {
    return {
      kind: 'checkout',
      title: 'Finish your order',
      body: `You have ${input.cartItems} ${input.cartItems === 1 ? 'item' : 'items'} in your cart.`,
      label: 'Go to cart',
      href: '/cart',
    };
  }
  if (input.latestOrder) {
    return {
      kind: 'view-order',
      title: 'Your latest order',
      body: 'See its items and status. Test steps will appear here once they’re connected.',
      label: 'View order',
      href: `/orders/${input.latestOrder.id}`,
    };
  }
  return {
    kind: 'book',
    title: 'Book your first kit',
    body: 'Choose a test, then order its kit.',
    label: 'Browse tests',
    href: '/tests',
  };
}

export interface DashboardSection {
  key: string;
  group: 'testing' | 'check-ins';
  label: string;
  description: string;
  /** Web route. */
  href: string;
  /** false: no service behind it yet; the page says so and links back. */
  connected: boolean;
}

export const DASHBOARD_SECTIONS: readonly DashboardSection[] = [
  { key: 'account.recent_orders', group: 'testing', label: 'Your orders', description: 'Sandbox orders and their status.', href: '/orders', connected: true },
  { key: 'account.tests', group: 'testing', label: 'Your tests', description: 'Kits you’ve ordered.', href: '/account/tests', connected: true },
  { key: 'account.reports', group: 'testing', label: 'Reports', description: 'Reviewed reports, once released.', href: '/account/reports', connected: false },
  { key: 'account.daily_log', group: 'check-ins', label: 'Daily log', description: 'Your check-ins.', href: '/account/log', connected: true },
  { key: 'account.progress_summary', group: 'check-ins', label: 'Progress', description: 'Your check-ins over time.', href: '/account/progress', connected: true },
];

export const NOT_CONNECTED_LABEL = 'Not connected yet';
