'use client';

import { MicrobeLoading } from '../MicrobeLoading';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  DASHBOARD_SECTIONS,
  SCALP_REVIEW_ORDER_ID,
  SCALP_REVIEW_STEPS,
  accountNextAction,
  cartCount,
} from '@rb-lab/shared';
import { useDailySession } from '../DailySession';
import { useCart } from '../cart/CartProvider';

const groups = [
  { key: 'testing', title: 'Orders and tests' },
  { key: 'check-ins', title: 'Check-ins' },
] as const;

export function AccountDashboard() {
  const [navigationOpen, setNavigationOpen] = useState(false);
  const daily = useDailySession();
  const { state: cart, placementState, history, historyState, scalpReview } = useCart();
  const signedIn = daily?.state.status === 'signedIn';

  useEffect(() => {
    if (history && signedIn) void history.loadFirst();
  }, [history, signedIn]);

  if (!daily || daily.state.status === 'restoring') return <MicrobeLoading>Checking your session…</MicrobeLoading>;
  if (!signedIn) {
    return (
      <div className="cart-empty dashboard-guest">
        <p>{daily.state.status === 'expired' ? 'Your session ended. Sign in again to open your account.' : 'Sign in to see your orders, tests and check-ins.'}</p>
        <Link href="/sign-in?next=%2Faccount" className="btn btn-primary">
          Sign in
        </Link>
        <Link href="/journeys" className="btn btn-quiet">
          Explore journeys
        </Link>
      </div>
    );
  }

  const list = historyState?.list;
  const latest = list?.status === 'ready' ? (list.items[0] ?? null) : null;
  const scalp = scalpReview ? SCALP_REVIEW_STEPS[scalpReview.step] : null;
  const next = scalp && !placementState?.attempt ? {
    kind: 'scalp', title: scalp.title, body: scalp.body,
    href: `/orders/${SCALP_REVIEW_ORDER_ID}`, label: 'View Scalp kit',
  } : accountNextAction({ attempt: placementState?.attempt ?? null, cartItems: cartCount(cart?.cart ?? null), latestOrder: latest });

  return (
    <div className="dashboard">
      <aside className="dashboard-aside">
        <button
          type="button"
          className="btn btn-secondary dashboard-navigation-toggle"
          aria-expanded={navigationOpen}
          aria-controls="dashboard-navigation"
          onClick={() => setNavigationOpen((open) => !open)}
        >
          Account menu
        </button>
        <nav id="dashboard-navigation" className="dashboard-groups" aria-label="Your account" data-expanded={navigationOpen}>
          {groups.map((group) => (
            <section className="dashboard-group" key={group.key} aria-labelledby={`dashboard-${group.key}`}>
              <h2 id={`dashboard-${group.key}`}>{group.title}</h2>
              <ul>
                {DASHBOARD_SECTIONS.filter((section) => section.group === group.key).map((section) => (
                  <li key={section.key}>
                    <Link href={section.href} className="dashboard-row">{section.label}</Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </nav>
      </aside>
      <div className="dashboard-main">
        <section className="dashboard-next" aria-labelledby="next-action-title">
          <div>
            <h2 id="next-action-title">{next.title}</h2>
            {next.kind !== 'book' && <p>{next.body}</p>}
          </div>
          <Link href={next.kind === 'book' ? '/journeys' : next.href} className="btn btn-primary">{next.kind === 'book' ? 'Explore journeys' : next.label}</Link>
        </section>
        <div className="dashboard-settings">
          <span>Signed in as <strong>{daily.state.email}</strong></span>
          <Link href="/sign-in">Sign-in settings</Link>
        </div>
      </div>
    </div>
  );
}
