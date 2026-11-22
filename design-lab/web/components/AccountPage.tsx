import type { ReactNode } from 'react';
import { AmbientAccents } from './AmbientAccents';
import { BackLink } from './BackLink';
import { AccountNav } from './orders/AccountNav';
import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';

/** Shell for signed-in pages: same header, gutter accents and footer as the stubs, plus the account sections (Relay 11). */
export function AccountPage({
  eyebrow, title, lede, children, back = { href: '/account', label: 'Back to Dashboard' },
}: {
  eyebrow: string;
  title: string;
  lede: string;
  back?: { href: string; label: string } | null;
  children: ReactNode;
}) {
  return (
    <>
      <SiteHeader />
      <div className="stub-shell">
        <AmbientAccents />
        <main id="main" tabIndex={-1} className="stub account-page">
          {back && <BackLink href={back.href}>{back.label}</BackLink>}
          <AccountNav />
          <p className="eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          <p className="lede">{lede}</p>
          {children}
        </main>
      </div>
      <div className="lower">
        <SiteFooter />
      </div>
    </>
  );
}
