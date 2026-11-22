/**
 * Google sign-in and password recovery — UI port and reviewer fixture
 * (Relay 09, plan 35 "Sign-in and account recovery").
 *
 * The screens depend only on AuthProviderPort. This relay ships the fixture
 * implementation used by explicitly labelled reviewer previews. Codex owns
 * the connected adapter: Supabase Auth Google with authorization code + PKCE
 * and allowlisted web / Android callbacks, recovery mail delivery and the
 * recovery-session password update. Until Codex verifies those, the entry
 * points stay hidden in the connected pilot (see authCapabilities).
 *
 * Rules the UI enforces regardless of adapter:
 *  - the return destination is an allowlisted internal path (safeReturnTo)
 *  - a provider callback never adds to the cart; a saved cart intent is
 *    offered once for confirmation on the originating page
 *  - recovery acknowledges every request neutrally (known or unknown email)
 *  - a recovery session only serves the reset form; after a confirmed reset
 *    the customer signs in again with the new password
 */
import type { AuthSession } from '../daily/backend';
import { DailyError } from '../daily/backend';
import type { FixtureBackend } from '../daily/fixture';

export type ProviderMode = 'fixture' | 'connected';
export type GoogleOutcome = 'success' | 'cancel' | 'failure';
export type RecoveryLinkState = 'valid' | 'expired' | 'used';

export interface AuthProviderPort {
  readonly mode: ProviderMode;
  /**
   * Fixture: resolves with the reviewer's chosen outcome. Connected (Codex):
   * starts the PKCE redirect; the session is completed by the callback route
   * and handed to SessionManager.adoptSession.
   */
  completeGoogle(outcome: GoogleOutcome): Promise<AuthSession>;
  /** Always resolves the same way for known and unknown accounts. Throws only for transport/service failure. */
  requestRecovery(email: string): Promise<void>;
  /** Exchange a recovery link for a reset-only session. */
  openRecoveryLink(state: RecoveryLinkState): Promise<{ resetToken: string }>;
  /** Set the new password with the reset-only session. Does not sign in. */
  resetPassword(resetToken: string, newPassword: string): Promise<void>;
}

export interface AuthCapabilities {
  google: 'off' | 'preview' | 'live';
  recovery: 'off' | 'preview' | 'live';
}

/**
 * Connected pilot: off until Codex sets the flag AND supplies the adapter
 * (NEXT_PUBLIC_RB_AUTH_GOOGLE=1 / NEXT_PUBLIC_RB_AUTH_RECOVERY=1, Expo
 * equivalents). Fixture backend: 'preview' — labelled reviewer fixtures.
 */
export function authCapabilities(env: { dailyMode: ProviderMode; google?: string; recovery?: string; hasConnectedAdapter?: boolean }): AuthCapabilities {
  if (env.dailyMode === 'fixture') return { google: 'preview', recovery: 'preview' };
  const live = (flag?: string) => (flag === '1' && env.hasConnectedAdapter ? 'live' : 'off') as 'live' | 'off';
  return { google: live(env.google), recovery: live(env.recovery) };
}

export interface ProviderFixtureControls {
  /** Next recovery request / reset fails with a service error (retry state). */
  failNextRecovery: boolean;
  failNextReset: boolean;
  latency: number;
}

export interface ProviderFixture extends AuthProviderPort {
  controls: ProviderFixtureControls;
  stats: { recoveryRequests: number; resets: number };
}

/** Fixture identity returned by "Continue with Google" in reviewer previews. */
export const GOOGLE_FIXTURE_EMAIL = 'ada.fixture@example.test';

export function createProviderFixture(daily: FixtureBackend, opts: Partial<ProviderFixtureControls> = {}): ProviderFixture {
  const controls: ProviderFixtureControls = { failNextRecovery: false, failNextReset: false, latency: 600, ...opts };
  const stats = { recoveryRequests: 0, resets: 0 };
  const resetTokens = new Set<string>();
  const wait = () => new Promise((r) => setTimeout(r, controls.latency));
  return {
    mode: 'fixture',
    controls,
    stats,
    async completeGoogle(outcome) {
      await wait();
      if (outcome === 'cancel') throw new DailyError('validation', 'Google sign-in was cancelled.', 0, 'PROVIDER_CANCELLED');
      if (outcome === 'failure') throw new DailyError('unavailable', 'Google sign-in didn’t complete.', 0, 'PROVIDER_FAILED');
      return daily.providerSession(GOOGLE_FIXTURE_EMAIL);
    },
    async requestRecovery() {
      await wait();
      if (controls.failNextRecovery) {
        controls.failNextRecovery = false;
        throw new DailyError('unavailable', 'Recovery email is temporarily unavailable.', 503);
      }
      stats.recoveryRequests += 1;
    },
    async openRecoveryLink(state) {
      await wait();
      if (state === 'expired') throw new DailyError('validation', 'This link has expired.', 0, 'LINK_EXPIRED');
      if (state === 'used') throw new DailyError('validation', 'This link has already been used.', 0, 'LINK_USED');
      const t = `fx-reset.${Date.now().toString(36)}`;
      resetTokens.add(t);
      return { resetToken: t };
    },
    async resetPassword(token) {
      await wait();
      if (!resetTokens.has(token)) throw new DailyError('validation', 'This link has already been used.', 0, 'LINK_USED');
      if (controls.failNextReset) {
        controls.failNextReset = false;
        throw new DailyError('unavailable', 'Couldn’t update your password right now.', 503);
      }
      resetTokens.delete(token);
      stats.resets += 1;
    },
  };
}

export interface PasswordCheck {
  ok: boolean;
  password: string | null;
  confirm: string | null;
}

export const MIN_NEW_PASSWORD = 10;

/** Client-side validation for the new-password form (the provider re-validates). */
export function checkNewPassword(password: string, confirm: string, email = ''): PasswordCheck {
  let p: string | null = null;
  if (password.length < MIN_NEW_PASSWORD) p = `Use at least ${MIN_NEW_PASSWORD} characters.`;
  else if (email && password.toLowerCase() === email.trim().toLowerCase()) p = 'Don’t use your email address as your password.';
  const c = !confirm ? 'Enter the same password again.' : confirm !== password ? 'The passwords don’t match.' : null;
  return { ok: !p && !c, password: p, confirm: c };
}
