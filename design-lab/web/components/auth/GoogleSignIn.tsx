'use client';

/**
 * Continue with Google (Relay 09). States: idle · opening · waiting for the
 * provider · completing · cancelled · failed (retry) · signed in → return to
 * the allowlisted destination. A saved cart selection is offered on that
 * page for one confirmation; the callback itself never adds to the cart.
 *
 * No Google artwork is reproduced here: when Codex enables the provider, the
 * button should follow Google's published sign-in branding assets.
 *
 * Reviewer fixture: the provider window is simulated by a clearly labelled
 * dialog whose buttons choose the outcome. Codex's connected adapter replaces
 * it with the real PKCE redirect (see AuthProviderPort).
 */
import { useEffect, useRef, useState } from 'react';
import { GOOGLE_FIXTURE_EMAIL, isDailyError, type AuthProviderPort, type GoogleOutcome, type SessionManager } from '@rb-lab/shared';

type Phase = 'idle' | 'waiting' | 'completing' | 'cancelled' | 'failed';

export function GoogleSignIn({
  provider,
  manager,
  disabled,
  onSignedIn,
}: {
  provider: AuthProviderPort;
  manager: SessionManager;
  disabled?: boolean;
  onSignedIn: () => void;
}) {
  const [phase, setPhase] = useState<Phase>('idle');
  const dialogRef = useRef<HTMLDialogElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (phase === 'waiting' && !d.open) d.showModal();
    if (phase !== 'waiting' && d.open) d.close();
  }, [phase]);
  useEffect(() => {
    if (phase === 'cancelled' || phase === 'failed') statusRef.current?.focus();
  }, [phase]);

  const finish = async (outcome: GoogleOutcome) => {
    setPhase('completing');
    try {
      const s = await provider.completeGoogle(outcome);
      await manager.adoptSession(s);
      setPhase('idle');
      onSignedIn();
    } catch (e) {
      setPhase(isDailyError(e) && e.code === 'PROVIDER_CANCELLED' ? 'cancelled' : 'failed');
      buttonRef.current?.focus();
    }
  };

  const busy = phase === 'waiting' || phase === 'completing';
  return (
    <div className="provider-signin">
      <button ref={buttonRef} type="button" className="btn btn-secondary provider-btn" disabled={disabled || busy} aria-busy={busy || undefined} onClick={() => setPhase('waiting')}>
        {phase === 'waiting' ? 'Opening Google…' : phase === 'completing' ? 'Finishing sign-in…' : 'Continue with Google'}
      </button>
      <div ref={statusRef} tabIndex={-1} aria-live="polite">
        {phase === 'cancelled' ? (
          <p className="daily-banner" data-tone="warning" role="status">
            Google sign-in was cancelled. Try again, or sign in with your email.
          </p>
        ) : null}
        {phase === 'failed' ? (
          <div className="daily-banner" data-tone="danger" role="alert">
            <span>Google sign-in didn’t complete. Nothing was changed.</span>
            <button type="button" className="btn btn-secondary btn-small" onClick={() => setPhase('waiting')}>
              Try again
            </button>
          </div>
        ) : null}
      </div>
      <dialog
        ref={dialogRef}
        className="trust-dialog provider-dialog"
        aria-labelledby="google-fixture-title"
        onCancel={(e) => {
          e.preventDefault();
          void finish('cancel');
        }}
      >
        <div className="trust-dialog-inner">
          <p className="reviewer-tag">Reviewer fixture · simulated provider</p>
          <h2 id="google-fixture-title">Google sign-in (simulation)</h2>
          <p className="daily-muted">
            In the live app this is Google’s own page. Choose what the provider returns. No Google account is contacted and no data leaves this page.
          </p>
          <div className="provider-choices">
            <button type="button" className="btn btn-primary" onClick={() => void finish('success')}>
              Continue as {GOOGLE_FIXTURE_EMAIL}
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => void finish('cancel')}>
              Cancel
            </button>
            <button type="button" className="btn btn-quiet" onClick={() => void finish('failure')}>
              Simulate a provider error
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
