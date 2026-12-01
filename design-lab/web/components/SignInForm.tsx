'use client';

/**
 * Sign-in (Relay 05; Relay 09 adds Google, recovery and the cart return).
 *
 * Password states: restoring · idle · submitting · invalid credentials ·
 * offline · service unavailable · session expired · signed in. Credentials
 * are sent once to the configured Auth service and never stored or logged;
 * the password is cleared after each attempt and re-masked on submit.
 *
 * Return: `?next=` must be an allowlisted internal path (safeReturnTo). If a
 * cart selection was saved before sign-in, the page says so and the customer
 * confirms it on the originating detail page; nothing is added here.
 *
 * Google and recovery: labelled reviewer fixtures on the fixture backend;
 * hidden in the connected pilot until Codex enables the provider
 * capability. Email/password always works.
 */
import { MicrobeLoading } from './MicrobeLoading';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { FIXTURE_ACCOUNTS, isDailyError, safeReturnTo, type CartIntent, type RecoveryLinkState } from '@rb-lab/shared';
import { GoogleSignIn } from './auth/GoogleSignIn';
import { PasswordField } from './auth/PasswordField';
import { RecoveryFlow, type RecoveryView } from './auth/RecoveryFlow';
import { useAuthProvider } from './auth/useAuthProvider';
import { useCart } from './cart/CartProvider';
import { BackendBadge, useDailySession } from './DailySession';

type Problem = { kind: 'invalid' | 'offline' | 'unavailable'; text: string } | null;
type View = 'signin' | RecoveryView;

const FALLBACK = '/account';

function query(name: string): string | null {
  if (typeof window === 'undefined') return null;
  return new URLSearchParams(window.location.search).get(name);
}

export function SignInForm() {
  const ctx = useDailySession();
  const { intents } = useCart();
  const router = useRouter();
  const { provider, caps } = useAuthProvider(ctx?.backend ?? null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<Problem>(null);
  const [view, setView] = useState<View>('signin');
  const [initialLink, setInitialLink] = useState<RecoveryLinkState | null>(null);
  const [intent, setIntent] = useState<CartIntent | null>(null);
  const [returnTo, setReturnTo] = useState('');
  const next = returnTo || FALLBACK;
  const errorRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    setReturnTo(safeReturnTo(query('next'), 'web', ''));
    setIntent(intents.get());
  }, [intents]);

  // Reviewer fixture deep link standing in for the emailed recovery link.
  useEffect(() => {
    const r = query('recovery');
    if (caps.recovery === 'preview' && (r === 'valid' || r === 'expired' || r === 'used')) {
      setInitialLink(r);
      setView('link');
    }
  }, [caps.recovery]);

  useEffect(() => {
    if (problem) errorRef.current?.focus();
  }, [problem]);

  if (!ctx || ctx.state.status === 'restoring') {
    return (
      <>
        <MicrobeLoading>Checking your session…</MicrobeLoading>
        <Link href={returnTo || '/'} className="btn btn-secondary">Cancel sign-in</Link>
      </>
    );
  }
  const { manager, backend, state } = ctx;

  if (view !== 'signin' && provider && caps.recovery !== 'off') {
    return (
      <div className="signin-stack">
        <BackendBadge backend={backend} />
        <RecoveryFlow
          provider={provider}
          view={view}
          setView={setView}
          email={email}
          setEmail={setEmail}
          initialLink={initialLink}
          onBackToSignIn={() => {
            setView('signin');
            setInitialLink(null);
            setPassword('');
            requestAnimationFrame(() => titleRef.current?.focus());
          }}
        />
      </div>
    );
  }

  if (state.status === 'signedIn') {
    return (
      <div className="daily-card">
        <BackendBadge backend={backend} />
        <p>
          Signed in as <strong>{state.email}</strong>.
        </p>
        <div className="daily-actions">
          <Link href={next} className="btn btn-primary">
            {next === FALLBACK ? 'Your dashboard' : 'Continue'}
          </Link>
          <button type="button" className="btn btn-secondary" onClick={() => manager.signOut()}>
            Sign out
          </button>
          <Link href="/" className="btn btn-quiet">Back to home</Link>
        </div>
      </div>
    );
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setProblem(null);
    setPasswordVisible(false);
    try {
      await manager.signIn(email.trim(), password);
      setPassword('');
      router.replace(next);
    } catch (err) {
      setPassword('');
      const kind = isDailyError(err) ? err.kind : 'unavailable';
      if (kind === 'invalid_credentials') setProblem({ kind: 'invalid', text: 'That email and password don’t match a synthetic account. Check both and try again.' });
      else if (kind === 'network') setProblem({ kind: 'offline', text: 'Can’t reach the sign-in service. Check your connection and try again.' });
      else setProblem({ kind: 'unavailable', text: 'Sign-in is temporarily unavailable. Try again in a moment.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="signin-stack">
      <form className="daily-card daily-form" onSubmit={submit} noValidate aria-busy={busy}>
        <h2 ref={titleRef} tabIndex={-1} className="sr-only">
          Sign in with email
        </h2>
        <BackendBadge backend={backend} />
        {state.status === 'expired' ? (
          <div className="daily-banner" data-tone="warning" role="status">
            Your session ended. Sign in again to continue.
          </div>
        ) : null}
        {intent ? (
          <div className="daily-banner" data-tone="info" role="status">
            <span>
              After you sign in, you’ll be asked to confirm adding{' '}
              <strong>{intent.item.option_label ? `${intent.item.title} · ${intent.item.option_label}` : intent.item.title}</strong> to your cart.
            </span>
          </div>
        ) : null}
        {problem ? (
          <div ref={errorRef} tabIndex={-1} className="daily-banner" data-tone="danger" role="alert" id="signin-error">
            {problem.text}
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
            aria-invalid={problem?.kind === 'invalid' || undefined}
            aria-describedby={problem ? 'signin-error' : undefined}
          />
        </label>
        <PasswordField
          id="signin-password"
          label="Password"
          value={password}
          onChange={setPassword}
          visible={passwordVisible}
          onToggle={() => setPasswordVisible((v) => !v)}
          autoComplete="current-password"
          disabled={busy}
          describedBy={problem ? 'signin-error' : undefined}
        />
        {provider && caps.recovery !== 'off' ? (
          <button type="button" className="link-button forgot-link" onClick={() => setView('request')}>
            Forgot password?
          </button>
        ) : null}
        <button type="submit" className="btn btn-primary" disabled={busy || !email || !password}>
          {busy ? <MicrobeLoading announce={false}>Signing in…</MicrobeLoading> : 'Sign in'}
        </button>
        <Link href={returnTo || '/'} replace className="btn btn-secondary" onNavigate={() => {
          if (intent?.returnTo === returnTo) intents.clear();
        }}>
          Cancel sign-in
        </Link>
        {backend.mode === 'fixture' ? (
          <p className="daily-muted">
            Fixture preview accounts: {FIXTURE_ACCOUNTS.map((a) => a.email).join(' or ')} with the public placeholder password “fixture-preview”. They only unlock this in-memory preview.
          </p>
        ) : (
          <p className="daily-muted">Use a synthetic pilot account. Your session is kept in this tab only; reloading signs you out.</p>
        )}
      </form>
      {provider && caps.google !== 'off' ? (
        <div className="daily-card signin-alt">
          <p className="signin-or">
            <span>or</span>
          </p>
          {caps.google === 'preview' ? <p className="reviewer-tag">Reviewer fixture · Google sign-in isn’t connected in this pilot</p> : null}
          <GoogleSignIn provider={provider} manager={manager} disabled={busy} onSignedIn={() => router.replace(next)} />
        </div>
      ) : null}
    </div>
  );
}
