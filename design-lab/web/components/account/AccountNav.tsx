'use client';

/**
 * Relay 31 · Account navigation: a sidebar on desktop and a compact
 * “Account menu” on phones (the existing dashboard CSS). The public site
 * header stays above it. Sign out clears this browser's session and returns
 * Home.
 */
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useLayoutEffect, useRef, useState } from 'react';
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

let lastPill: { top: number; left: number; width: number; height: number } | null = null;

export function AccountNav() {
  const pathname = usePathname() ?? '/account';
  const router = useRouter();
  const daily = useDailySession();
  const [open, setOpen] = useState(false);
  const signedIn = daily?.state.status === 'signedIn';
  const navRef = useRef<HTMLElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  // A highlight slides from the previous page's row to this one. Each page
  // mounts its own sidebar, so the last position is kept between mounts.
  useLayoutEffect(() => {
    const nav = navRef.current;
    const pill = pillRef.current;
    if (!nav || !pill) return;
    const place = (animate: boolean) => {
      const row = nav.querySelector<HTMLElement>('.dashboard-row[aria-current="page"]');
      if (!row || !row.offsetParent) { pill.style.opacity = '0'; return; }
      const navBox = nav.getBoundingClientRect();
      const box = row.getBoundingClientRect();
      const to = { top: box.top - navBox.top, left: box.left - navBox.left, width: box.width, height: box.height };
      const from = lastPill;
      pill.style.transition = 'none';
      if (animate && from && from.width === to.width) {
        pill.style.transform = `translate(${from.left}px, ${from.top}px)`;
        pill.style.height = `${from.height}px`;
      } else {
        pill.style.transform = `translate(${to.left}px, ${to.top}px)`;
        pill.style.height = `${to.height}px`;
      }
      pill.style.width = `${to.width}px`;
      pill.style.opacity = '1';
      void pill.offsetWidth;
      pill.style.transition = '';
      pill.style.transform = `translate(${to.left}px, ${to.top}px)`;
      pill.style.height = `${to.height}px`;
      lastPill = to;
    };
    place(true);
    const ro = new ResizeObserver(() => place(false));
    ro.observe(nav);
    return () => ro.disconnect();
  }, [pathname, open]);
  return (
    <aside className="dashboard-aside">
      <button type="button" className="btn btn-secondary dashboard-navigation-toggle" aria-expanded={open}
        aria-controls="account-navigation" onClick={() => setOpen((o) => !o)}>
        Account menu
      </button>
      <nav ref={navRef} id="account-navigation" className="dashboard-groups" aria-label="Your account" data-expanded={open}>
        <span ref={pillRef} className="dashboard-pill" aria-hidden="true" />
        {ACCOUNT_GROUPS.map((group) => (
          <section className="dashboard-group" key={group.key} aria-labelledby={`account-nav-${group.key}`}>
            <h2 id={`account-nav-${group.key}`}>{group.title}</h2>
            <ul>
              {group.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} scroll={false} className="dashboard-row" aria-current={pathname === link.href ? 'page' : undefined}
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
export function AccountLayout({ children, lede }: { children: React.ReactNode; lede?: string }) {
  return (
    <div className="dashboard">
      <AccountNav />
      <div className="dashboard-main">
        {lede ? <p className="dashboard-lede">{lede}</p> : null}
        {children}
      </div>
    </div>
  );
}
