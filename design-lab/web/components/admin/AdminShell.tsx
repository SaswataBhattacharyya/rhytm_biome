'use client';

/**
 * Admin Hub chrome (Relay 13, plan 19 wireframe: logo · Admin Hub ·
 * environment · account). Staff pages do not use the customer header or menu,
 * and no customer page links here. Every admin page offers an exit from the
 * hub; pages below the hub also offer Back to Admin Hub. `confirmLeave` lets
 * an editor with unsaved changes hold an in-app exit for confirmation.
 */
import Link from 'next/link';
import type { MouseEvent, ReactNode } from 'react';
import { Logo } from '../Logo';
import { useDailySession } from '../DailySession';
import { usePublishedVisibility } from '../publishing/VisibilityProvider';

export function AdminShell({
  children,
  backToHub = false,
  confirmLeave,
}: {
  children: ReactNode;
  backToHub?: boolean;
  /** Return false to cancel an in-app exit (the editor then asks to confirm). */
  confirmLeave?: (href: string) => boolean;
}) {
  const daily = useDailySession();
  const pub = usePublishedVisibility();
  const email = daily?.state.status === 'signedIn' ? daily.state.email : null;
  const mode = pub?.backends.mode ?? 'fixture';
  const guard = (href: string) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (confirmLeave && !confirmLeave(href)) e.preventDefault();
  };
  return (
    <div className="admin-root">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="admin-bar">
        <Link href="/" className="admin-logo" aria-label="Rhythm Biome home — leaves Admin Hub" onClick={guard('/')}>
          <Logo height={31} />
        </Link>
        <p className="admin-title">Admin Hub</p>
        <span className="admin-env" data-mode={mode}>
          {mode === 'connected' ? `Connected · ${pub?.backends.admin.label ?? 'local pilot'}` : 'Synthetic preview · not connected'}
        </span>
        <div className="admin-bar-end">
          {email ? <span className="admin-who">{email}</span> : null}
          <Link href="/" className="btn btn-quiet admin-exit" onClick={guard('/')}>
            Exit Admin Hub
          </Link>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="admin-main">
        {backToHub ? (
          <nav aria-label="Admin Hub" className="admin-crumbs">
            <Link href="/admin" className="admin-back" onClick={guard('/admin')}>
              <span aria-hidden="true">←</span> Back to Admin Hub
            </Link>
          </nav>
        ) : null}
        {children}
      </main>
    </div>
  );
}

/** Sign-in link that returns to this admin page after sign-in (allowlisted return). */
/** Admin pages a sign-in may return to (each is on the shared return allowlist). */
export type AdminPath = '/admin' | '/admin/content/layouts/visibility' | '/admin/catalogue/tests' | '/admin/catalogue/kits' | '/admin/catalogue/products';

export function adminSignInHref(path: AdminPath) {
  return `/sign-in?next=${encodeURIComponent(path)}`;
}
