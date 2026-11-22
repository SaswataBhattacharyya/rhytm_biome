/**
 * Visibility publication selection (Relay 13).
 *
 * Connected clients (catalogue source `api` with an API base) read the
 * published revision from the shared public route and default to it. The
 * synthetic fixture is used only for fixture previews; it is labelled in the
 * UI and never mixed with a connected catalogue.
 */
import type { VisibilityAdminPort, VisibilityPublicPort } from './ports';
import { createHttpVisibility } from './ports';
import { createVisibilityFixture, type VisibilityFixture } from './fixture';

export interface VisibilityBackends {
  mode: 'connected' | 'fixture';
  public: VisibilityPublicPort;
  admin: VisibilityAdminPort;
  /** Present only for the synthetic fixture (reviewer faults, audit). */
  fixture: VisibilityFixture | null;
}

export function selectVisibilityBackends(env: {
  catalogSource?: string;
  apiBase?: string;
  /** Fixture identity (daily fixture backend) — used only when not connected. */
  fixtureUserIdFor?: (token: string) => string;
  fixturePublishers?: readonly string[];
}): VisibilityBackends {
  if (env.catalogSource === 'api' && env.apiBase) {
    const http = createHttpVisibility({ apiBase: env.apiBase });
    return { mode: 'connected', public: http.public, admin: http.admin, fixture: null };
  }
  const fx = createVisibilityFixture({
    userIdFor: env.fixtureUserIdFor ?? (() => {
      throw new Error('no fixture identity');
    }),
    publishers: env.fixturePublishers ?? [],
  });
  return { mode: 'fixture', public: fx.public, admin: fx.admin, fixture: fx };
}
