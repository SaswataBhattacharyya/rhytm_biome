'use client';

/**
 * Google and recovery capability for the web sign-in (Relay 09).
 * Fixture backend → labelled reviewer fixture (ProviderFixture). Connected
 * pilot → hidden until Codex supplies the PKCE / recovery adapter and sets
 * NEXT_PUBLIC_RB_AUTH_GOOGLE=1 / NEXT_PUBLIC_RB_AUTH_RECOVERY=1.
 * Review-only `?authFault=recovery|reset` makes the next fixture request fail.
 */
import { useMemo } from 'react';
import { authCapabilities, createProviderFixture, type AuthProviderPort, type DailyBackend, type FixtureBackend, type ProviderFixture } from '@rb-lab/shared';

const fixtures = new WeakMap<DailyBackend, ProviderFixture>();

export function useAuthProvider(backend: DailyBackend | null): { provider: AuthProviderPort | null; caps: ReturnType<typeof authCapabilities> } {
  return useMemo(() => {
    if (!backend) return { provider: null, caps: { google: 'off', recovery: 'off' } as const };
    const caps = authCapabilities({
      dailyMode: backend.mode,
      google: process.env.NEXT_PUBLIC_RB_AUTH_GOOGLE,
      recovery: process.env.NEXT_PUBLIC_RB_AUTH_RECOVERY,
      hasConnectedAdapter: false, // Codex: set true once the connected adapter is wired here
    });
    if (backend.mode !== 'fixture') return { provider: null, caps };
    let fx = fixtures.get(backend);
    if (!fx) {
      const fault = typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('authFault');
      fx = createProviderFixture(backend as FixtureBackend, { failNextRecovery: fault === 'recovery', failNextReset: fault === 'reset' });
      fixtures.set(backend, fx);
    }
    return { provider: fx, caps };
  }, [backend]);
}
