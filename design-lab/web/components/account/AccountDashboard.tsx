'use client';

/**
 * Relay 31 · Account Overview. Leads with the customer's next verified action
 * (the first of the shared `careUpdates`, the same rules as the app's Our
 * Solutions and Account), lists the other current updates, then the account
 * sections. Guests sign in and return here.
 */
import Link from 'next/link';
import { useEffect } from 'react';
import { cartCount } from '@rb-lab/shared';
import { MicrobeLoading } from '../MicrobeLoading';
import { useDailySession } from '../DailySession';
import { useCart } from '../cart/CartProvider';
import { AccountLayout } from './AccountNav';
import { updateHref, useCare } from './useCare';

export function AccountDashboard() {
  const daily = useDailySession();
  const { state: cart, history } = useCart();
  const { updates, cached, scenario } = useCare();
  const signedIn = daily?.state.status === 'signedIn';

  useEffect(() => {
    if (history && signedIn) void history.loadFirst();
  }, [history, signedIn]);

  if (!daily || daily.state.status === 'restoring') return <MicrobeLoading>Checking your session…</MicrobeLoading>;
  if (!signedIn) return <AccountSignIn next="/account" expired={daily.state.status === 'expired'} />;

  const [next, ...rest] = updates;
  const items = cartCount(cart?.cart ?? null);
  return (
    <AccountLayout>
      {next ? (
        <section className="dashboard-next" aria-labelledby="next-action-title" data-priority={next.priority}>
          <div>
            <p className="eyebrow">Your next step</p>
            <h2 id="next-action-title">{next.title}</h2>
            <p>{next.detail}</p>
          </div>
          <Link href={updateHref(next.target)} className="btn btn-primary">{next.label}</Link>
        </section>
      ) : (
        <section className="dashboard-next" aria-labelledby="next-action-title">
          <div>
            <h2 id="next-action-title">No updates right now</h2>
            <p>Orders, kits and reports will show here.</p>
          </div>
          <Link href="/journeys" className="btn btn-primary">Explore Our Solutions</Link>
        </section>
      )}
      {rest.length ? (
        <section className="dashboard-group" aria-labelledby="more-updates">
          <h2 id="more-updates">Other updates</h2>
          <ul>
            {rest.map((u) => (
              <li key={u.id}>
                <Link href={updateHref(u.target)} className="dashboard-row account-update" data-priority={u.priority}>
                  <span><strong>{u.title}</strong><br /><small>{u.detail}</small></span>
                  <span className="account-update-cta">{u.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {items ? (
        <p className="dashboard-settings"><span>{items} {items === 1 ? 'item is' : 'items are'} in your cart.</span><Link href="/cart">Go to cart</Link></p>
      ) : null}
      {cached ? <p className="daily-banner" data-tone="warning" role="status">Showing your last saved updates.</p> : null}
      {scenario ? <p className="cart-hint">Reviewer fixture · {scenario === 'sim3' ? 'sim3 · Report ready' : 'Competing updates'}</p> : null}
      <div className="dashboard-settings">
        <span>Signed in as <strong>{daily.state.email}</strong></span>
        <Link href="/account/profile">Profile</Link>
      </div>
    </AccountLayout>
  );
}

/** Guest entry for any account page; sign-in returns to `next`. */
export function AccountSignIn({ next, expired }: { next: string; expired?: boolean }) {
  return (
    <div className="cart-empty dashboard-guest">
      <p>{expired ? 'Your session ended. Sign in again to open your account.' : 'Sign in to see your orders, kits, reports and check-ins.'}</p>
      <Link href={`/sign-in?next=${encodeURIComponent(next)}`} className="btn btn-primary">Sign in</Link>
      <Link href="/journeys" className="btn btn-quiet">Explore Our Solutions</Link>
    </div>
  );
}
