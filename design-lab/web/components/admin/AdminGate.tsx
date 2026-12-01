'use client';

/**
 * Admin access states (Relay 13). Rendered for every state except `ready`;
 * none of them contains a publishing control. Each offers a way out of the
 * hub (and Back to Admin Hub below it via AdminShell).
 */
import { MicrobeLoading } from '../MicrobeLoading';
import Link from 'next/link';
import { adminSignInHref, type AdminReturnPath, type EditorState } from '@rb-lab/shared';
import { useDailySession } from '../DailySession';

export function AdminGate({
  state,
  sessionStatus,
  path,
  title,
  onRetry,
}: {
  state: EditorState;
  sessionStatus: string;
  path: AdminReturnPath;
  title: string;
  onRetry: () => void;
}) {
  const daily = useDailySession();
  if (sessionStatus === 'restoring' || state.s === 'loading') {
    return (
      <section className="admin-gate" aria-busy="true" data-state="loading">
        <h1>{title}</h1>
        <MicrobeLoading>Checking access…</MicrobeLoading>
      </section>
    );
  }
  if (state.s === 'signedOut') {
    return (
      <section className="admin-gate" data-state="signed-out">
        <h1>{title}</h1>
        <p className="lede">
          {state.reason === 'expired' ? 'Your session ended. Sign in again with your staff account to continue.' : 'Sign in with a staff account to open the Admin Hub.'}
        </p>
        <div className="admin-actions">
          <Link href={adminSignInHref(path)} className="btn btn-primary">
            Sign in
          </Link>
          <Link href="/" className="btn btn-secondary">
            Leave Admin Hub
          </Link>
        </div>
      </section>
    );
  }
  if (state.s === 'denied') {
    return (
      <section className="admin-gate" data-state="denied">
        <h1>You don’t have access to this page</h1>
        <p className="lede">
          {daily?.state.email ? `${daily.state.email} doesn’t have publishing access. ` : ''}
          Staff access is granted by the Rhythm Biome service, not by this browser. Nothing in your account has changed.
        </p>
        <div className="admin-actions">
          <Link href="/account" className="btn btn-primary">
            Go to your account
          </Link>
          <Link href="/" className="btn btn-secondary">
            Back to the homepage
          </Link>
          <button type="button" className="btn btn-quiet" onClick={() => void daily?.manager.signOut()}>
            Sign out to use another account
          </button>
        </div>
      </section>
    );
  }
  if (state.s === 'unavailable') {
    return (
      <section className="admin-gate" data-state="unavailable">
        <h1>{title}</h1>
        <p className="lede" role="alert">
          {state.message} Your session is unchanged.
        </p>
        <div className="admin-actions">
          <button type="button" className="btn btn-primary" onClick={onRetry}>
            Try again
          </button>
          <Link href="/" className="btn btn-secondary">
            Leave Admin Hub
          </Link>
        </div>
      </section>
    );
  }
  return null;
}
