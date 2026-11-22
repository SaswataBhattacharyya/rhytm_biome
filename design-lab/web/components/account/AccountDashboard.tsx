'use client';

/**
 * Dashboard: the signed-in Account landing (Relay 12, plan 35 "Account
 * dashboard"). One next action, then the account sections with a small
 * recent-order summary. Sections without a connected service say so and
 * still open their page, which links back here. Guests are offered sign-in
 * and return here afterwards.
 */
import Link from 'next/link';
import { useEffect } from 'react';
import {
  DASHBOARD_SECTIONS,
  NOT_CONNECTED_LABEL,
  PAYMENT_STATE_LABEL,
  accountNextAction,
  cartCount,
  formatINR,
  formatOrderDate,
} from '@rb-lab/shared';
import { useDailySession } from '../DailySession';
import { useCart } from '../cart/CartProvider';

export function AccountDashboard() {
  const daily = useDailySession();
  const { state: cart, placementState, history, historyState, ordersBackend } = useCart();
  const signedIn = daily?.state.status === 'signedIn';

  useEffect(() => {
    document.title = 'Your account — Rhythm Biome';
  }, []);
  useEffect(() => {
    if (history && signedIn) void history.loadFirst();
  }, [history, signedIn]);

  if (!daily || daily.state.status === 'restoring') return <p className="daily-muted">Checking your session…</p>;
  if (!signedIn) {
    return (
      <div className="cart-empty">
        <p>{daily.state.status === 'expired' ? 'Your session ended. Sign in again to open your account.' : 'Sign in to see your orders, tests and check-ins.'}</p>
        <Link href="/sign-in?next=%2Faccount" className="btn btn-primary">
          Sign in
        </Link>
        <Link href="/tests" className="btn btn-quiet">
          Browse tests
        </Link>
      </div>
    );
  }

  const list = historyState?.list;
  const latest = list?.status === 'ready' ? (list.items[0] ?? null) : null;
  const next = accountNextAction({ attempt: placementState?.attempt ?? null, cartItems: cartCount(cart?.cart ?? null), latestOrder: latest });

  const ordersSummary = (): string => {
    if (!ordersBackend) return 'Orders aren’t available in this build.';
    if (!list || list.status === 'idle' || list.status === 'loading') return 'Loading your orders…';
    if (list.status === 'error') return 'Couldn’t load your orders.';
    if (!latest) return 'No orders yet.';
    return `Latest: ${formatOrderDate(latest.created_at)} · ${formatINR(latest.total_paise)} · ${PAYMENT_STATE_LABEL[latest.payment_state]}`;
  };

  return (
    <div className="dashboard">
      <p className="daily-muted dashboard-who">
        Signed in as <strong>{daily.state.email}</strong> ·{' '}
        <Link href="/sign-in" className="dashboard-settings">
          Sign-in and sign out
        </Link>
      </p>
      <section className="next-action" aria-labelledby="next-action-title">
        <p className="eyebrow">Next</p>
        <h2 id="next-action-title">{next.title}</h2>
        <p>{next.body}</p>
        <Link href={next.href} className="btn btn-primary">
          {next.label}
        </Link>
      </section>
      <h2 className="dashboard-sections-title" id="dashboard-sections">
        Your account
      </h2>
      <ul className="dashboard-sections" aria-labelledby="dashboard-sections">
        {DASHBOARD_SECTIONS.map((sec) => (
          <li key={sec.key}>
            <Link
              href={sec.href}
              className="dashboard-row"
              aria-describedby={`dash-${sec.key.replace(/\W/g, '-')}`}
            >
              <span className="dr-main">
                <span className="dr-title">{sec.label}</span>
                <span className="dr-desc" id={`dash-${sec.key.replace(/\W/g, '-')}`}>
                  {sec.key === 'account.recent_orders' ? ordersSummary() : sec.description}
                </span>
              </span>
              {!sec.connected ? <span className="dr-chip">{NOT_CONNECTED_LABEL}</span> : null}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
