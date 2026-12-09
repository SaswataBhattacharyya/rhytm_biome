'use client';

/**
 * Relay 31 · Account navigation: a sidebar on desktop and a compact
 * “Account menu” on phones (the existing dashboard CSS). The public site
 * header stays above it. Sign out clears this browser's session and returns
 * Home.
 */
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { useDailySession } from '../DailySession';

export const ACCOUNT_GROUPS = [
  {
    key: 'care', title: 'Your care', links: [
      { href: '/account', label: 'Overview' },
      { href: '/orders', label: 'Orders & deliveries' },
      { href: '/account/tests', label: 'Kits & samples' },
      { href: '/account/reports', label: 'Reports' },
      { href: '/account/progress', label: 'Progress & retests' },
      { href: '/account/log', label: 'Daily log' },
    ],
  },
  {
    key: 'account', title: 'Your account', links: [
      { href: '/account/profile', label: 'Profile' },
      { href: '/account/settings', label: 'Settings' },
      { href: '/account/addresses', label: 'Saved addresses' },
      { href: '/account/privacy', label: 'Privacy & consent' },
      { href: '/account/help', label: 'Help & Support' },
    ],
  },
] as const;

export function AccountNav() {
  const pathname = usePathname() ?? '/account';
  const router = useRouter();
  const daily = useDailySession();
  const [open, setOpen] = useState(false);
  const signedIn = daily?.state.status === 'signedIn';
  return (
    <aside className="dashboard-aside">
      <button type="button" className="btn btn-secondary dashboard-navigation-toggle" aria-expanded={open}
        aria-controls="account-navigation" onClick={() => setOpen((o) => !o)}>
        Account menu
      </button>
      <nav id="account-navigation" className="dashboard-groups" aria-label="Your account" data-expanded={open}>
        {ACCOUNT_GROUPS.map((group) => (
          <section className="dashboard-group" key={group.key} aria-labelledby={`account-nav-${group.key}`}>
            <h2 id={`account-nav-${group.key}`}>{group.title}</h2>
            <ul>
              {group.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="dashboard-row" aria-current={pathname === link.href ? 'page' : undefined}
                    onClick={() => setOpen(false)}>{link.label}</Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {signedIn ? (
          <button type="button" className="btn btn-quiet account-sign-out" onClick={async () => {
            await daily?.manager.signOut();
            router.push('/');
          }}>Sign out</button>
        ) : null}
      </nav>
    </aside>
  );
}

/** Two-column account layout: navigation + the page's own content. */
export function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="dashboard">
      <AccountNav />
      <div className="dashboard-main">{children}</div>
    </div>
  );
}
