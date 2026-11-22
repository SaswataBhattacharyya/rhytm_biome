'use client';

/**
 * Password recovery UI (Relay 09, plan 35).
 *
 *  request   email prefilled from the sign-in form (memory only) → Send link
 *  sent      neutral acknowledgement for known and unknown accounts; resend
 *            after a short wait; service failure → retry
 *  link      opening the emailed link → valid (reset form) / expired / used
 *  reset     new password + confirmation, each masked by default with its
 *            own eye control, re-masked on submit; clear validation
 *  done      confirmed reset → back to sign-in with the email kept
 *
 * The recovery session only unlocks the reset form: it never signs in, opens
 * the cart or returns to another page. Reviewer fixture controls are
 * labelled; Codex's adapter replaces them with the emailed link.
 */
import { useEffect, useRef, useState, type FormEvent, type RefObject } from 'react';
import { checkNewPassword, isDailyError, MIN_NEW_PASSWORD, type AuthProviderPort, type RecoveryLinkState } from '@rb-lab/shared';
import { PasswordField } from './PasswordField';

export type RecoveryView = 'request' | 'sent' | 'link' | 'reset' | 'done' | 'link-invalid';

const RESEND_WAIT_S = 30;

function useHeadingFocus(dep: unknown) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, [dep]);
  return ref;
}

export function RecoveryFlow({
  provider,
  view,
  setView,
  email,
  setEmail,
  initialLink,
  onBackToSignIn,
}: {
  provider: AuthProviderPort;
  view: RecoveryView;
  setView: (v: RecoveryView) => void;
  email: string;
  setEmail: (v: string) => void;
  initialLink: RecoveryLinkState | null;
  onBackToSignIn: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [wait, setWait] = useState(0);
  const [linkProblem, setLinkProblem] = useState<'expired' | 'used' | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const heading = useHeadingFocus(view);
  const opened = useRef(false);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const openLink = async (state: RecoveryLinkState) => {
    setView('link');
    setProblem(null);
    try {
      const { resetToken } = await provider.openRecoveryLink(state);
      setToken(resetToken);
      setView('reset');
    } catch (e) {
      setLinkProblem(isDailyError(e) && e.code === 'LINK_USED' ? 'used' : 'expired');
      setView('link-invalid');
    }
  };

  useEffect(() => {
    if (initialLink && !opened.current) {
      opened.current = true;
      void openLink(initialLink);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialLink]);

  const send = async (e?: FormEvent) => {
    e?.preventDefault();
    if (busy) return;
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setProblem('Enter the email address you sign in with.');
      return;
    }
    setBusy(true);
    setProblem(null);
    try {
      await provider.requestRecovery(email.trim());
      setWait(RESEND_WAIT_S);
      setView('sent');
    } catch {
      setProblem('We couldn’t send the email right now. Try again in a moment.');
    } finally {
      setBusy(false);
    }
  };

  if (view === 'request') {
    return (
      <form className="daily-card daily-form" onSubmit={send} noValidate aria-busy={busy}>
        <h2 ref={heading} tabIndex={-1} className="form-title">
          Reset your password
        </h2>
        <p className="daily-muted">Enter your email. If it belongs to an account, we’ll send a link to choose a new password.</p>
        {problem ? (
          <div className="daily-banner" data-tone="danger" role="alert" id="recover-error">
            {problem}
          </div>
        ) : null}
        <label className="daily-field">
          <span>Email</span>
          <input
            type="email"
            name="email"
            autoComplete="username"
            inputMode="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-describedby={problem ? 'recover-error' : undefined}
          />
        </label>
        <button type="submit" className="btn btn-primary" disabled={busy || !email}>
          {busy ? 'Sending…' : 'Send reset link'}
        </button>
        <button type="button" className="btn btn-quiet" onClick={onBackToSignIn}>
          Back to sign in
        </button>
      </form>
    );
  }

  if (view === 'sent') {
    return (
      <div className="daily-card daily-form">
        <h2 ref={heading} tabIndex={-1} className="form-title">
          Check your email
        </h2>
        <p role="status">
          If an account exists for <strong>{email.trim()}</strong>, we’ve sent a link to reset its password. The link works once and expires soon.
        </p>
        {problem ? (
          <div className="daily-banner" data-tone="danger" role="alert">
            {problem}
          </div>
        ) : null}
        <button type="button" className="btn btn-secondary" disabled={busy || wait > 0} onClick={() => void send()}>
          {busy ? 'Sending…' : wait > 0 ? `Resend in ${wait} s` : 'Resend link'}
        </button>
        <button type="button" className="btn btn-quiet" onClick={() => setView('request')}>
          Use a different email
        </button>
        <button type="button" className="btn btn-quiet" onClick={onBackToSignIn}>
          Back to sign in
        </button>
        <div className="reviewer-panel" role="group" aria-label="Reviewer fixture: open the emailed link">
          <p className="reviewer-tag">Reviewer fixture · emailed link</p>
          <div className="cart-actions">
            <button type="button" className="btn btn-secondary btn-small" onClick={() => void openLink('valid')}>
              Open valid link
            </button>
            <button type="button" className="btn btn-secondary btn-small" onClick={() => void openLink('expired')}>
              Open expired link
            </button>
            <button type="button" className="btn btn-secondary btn-small" onClick={() => void openLink('used')}>
              Open used link
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (view === 'link') {
    return (
      <p className="daily-muted" role="status">
        Checking your reset link…
      </p>
    );
  }

  if (view === 'link-invalid') {
    return (
      <div className="daily-card daily-form">
        <h2 ref={heading} tabIndex={-1} className="form-title">
          {linkProblem === 'used' ? 'This link has already been used' : 'This link has expired'}
        </h2>
        <p>Reset links work once and only for a short time. Ask for a new one to continue.</p>
        <button type="button" className="btn btn-primary" onClick={() => setView('request')}>
          Send a new link
        </button>
        <button type="button" className="btn btn-quiet" onClick={onBackToSignIn}>
          Back to sign in
        </button>
      </div>
    );
  }

  if (view === 'reset' && token) {
    return <ResetForm provider={provider} token={token} email={email} heading={heading} onDone={() => setView('done')} onLinkGone={() => { setLinkProblem('used'); setView('link-invalid'); }} />;
  }

  if (view === 'done') {
    return (
      <div className="daily-card daily-form">
        <h2 ref={heading} tabIndex={-1} className="form-title">
          Password updated
        </h2>
        <p role="status">Sign in with your new password to continue.</p>
        <button type="button" className="btn btn-primary" onClick={onBackToSignIn}>
          Back to sign in
        </button>
      </div>
    );
  }
  return null;
}

function ResetForm({
  provider,
  token,
  email,
  heading,
  onDone,
  onLinkGone,
}: {
  provider: AuthProviderPort;
  token: string;
  email: string;
  heading: RefObject<HTMLHeadingElement | null>;
  onDone: () => void;
  onLinkGone: () => void;
}) {
  const [pw, setPw] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show1, setShow1] = useState(false);
  const [show2, setShow2] = useState(false);
  const [errors, setErrors] = useState<{ password: string | null; confirm: string | null }>({ password: null, confirm: null });
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const firstInvalid = useRef<HTMLFormElement>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setShow1(false);
    setShow2(false);
    const c = checkNewPassword(pw, confirm, email);
    setErrors({ password: c.password, confirm: c.confirm });
    if (!c.ok) {
      requestAnimationFrame(() => firstInvalid.current?.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    setBusy(true);
    setProblem(null);
    try {
      await provider.resetPassword(token, pw);
      setPw('');
      setConfirm('');
      onDone();
    } catch (err) {
      if (isDailyError(err) && err.code === 'LINK_USED') onLinkGone();
      else setProblem('We couldn’t update your password right now. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form ref={firstInvalid} className="daily-card daily-form" onSubmit={submit} noValidate aria-busy={busy}>
      <h2 ref={heading} tabIndex={-1} className="form-title">
        Choose a new password
      </h2>
      {email ? <input type="email" name="email" autoComplete="username" value={email} readOnly hidden /> : null}
      {problem ? (
        <div className="daily-banner" data-tone="danger" role="alert">
          {problem}
        </div>
      ) : null}
      <PasswordField
        id="new-password"
        label="New password"
        value={pw}
        onChange={setPw}
        visible={show1}
        onToggle={() => setShow1((v) => !v)}
        autoComplete="new-password"
        disabled={busy}
        error={errors.password}
        hint={`At least ${MIN_NEW_PASSWORD} characters.`}
      />
      <PasswordField
        id="confirm-password"
        label="Confirm new password"
        value={confirm}
        onChange={setConfirm}
        visible={show2}
        onToggle={() => setShow2((v) => !v)}
        autoComplete="new-password"
        disabled={busy}
        error={errors.confirm}
      />
      <button type="submit" className="btn btn-primary" disabled={busy}>
        {busy ? 'Saving…' : 'Save new password'}
      </button>
    </form>
  );
}
