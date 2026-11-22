'use client';

/**
 * Signed-in account sections (Relay 11 added Your orders; Relay 12 adds the
 * Dashboard, Your tests and Reports). Every account page shows this list, so
 * each one has a named way back to the Dashboard. The current section is
 * marked for assistive technology.
 */
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [
  { href: '/account', label: 'Dashboard' },
  { href: '/orders', label: 'Your orders' },
  { href: '/account/tests', label: 'Your tests' },
  { href: '/account/reports', label: 'Reports' },
  { href: '/account/log', label: 'Daily log' },
  { href: '/account/progress', label: 'Progress' },
];

export function AccountNav() {
  const path = usePathname() ?? '';
  return (
    <nav className="account-nav" aria-label="Your account">
      <ul>
        {LINKS.map((l) => {
          const current = path === l.href || (l.href === '/orders' && path.startsWith('/orders/'));
          return (
            <li key={l.href}>
              <Link href={l.href} aria-current={current ? 'page' : undefined}>
                {l.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
