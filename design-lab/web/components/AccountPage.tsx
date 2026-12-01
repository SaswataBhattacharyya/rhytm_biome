import type { ReactNode } from 'react';
import { AmbientAccents } from './AmbientAccents';
import { BackLink } from './BackLink';
import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';

/** Shared shell for account and sign-in pages. */
export function AccountPage({
  eyebrow, title, lede, children, headerArt,
  back = { href: '/account', label: 'Back to Dashboard' },
}: {
  eyebrow?: string;
  title: string;
  lede?: string;
  back?: { href: string; label: string } | null;
  children?: ReactNode;
  headerArt?: ReactNode;
}) {
  return (
    <>
      <SiteHeader />
      <div className="stub-shell">
        <AmbientAccents />
        <main id="main" tabIndex={-1} className="stub account-page">
          {back && <BackLink href={back.href}>{back.label}</BackLink>}
          {eyebrow && <p className="eyebrow">{eyebrow}</p>}
          <header>
            {headerArt}
            <h1>{title}</h1>
          </header>
          {lede && <p className="lede">{lede}</p>}
          {children}
        </main>
      </div>
      <div className="lower">
        <SiteFooter />
      </div>
    </>
  );
}
