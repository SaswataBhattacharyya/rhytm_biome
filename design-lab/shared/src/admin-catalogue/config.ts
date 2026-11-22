/**
 * Inventory adapter selection (Relay 14): connected when the catalogue reads
 * the API (same rule as published visibility); otherwise the SYNTHETIC
 * fixture, labelled in the UI and never mixed with connected data.
 */
import { createInventoryFixture, type InventoryFixture } from './fixture';
import { createHttpInventory, type InventoryPort } from './inventory';

export function selectInventoryPort(env: {
  catalogSource?: string;
  apiBase?: string;
  fixtureUserIdFor?: (token: string) => string;
  fixturePublishers?: readonly string[];
}): { port: InventoryPort; fixture: InventoryFixture | null } {
  if (env.catalogSource === 'api' && env.apiBase) return { port: createHttpInventory({ apiBase: env.apiBase }), fixture: null };
  const fx = createInventoryFixture({
    userIdFor:
      env.fixtureUserIdFor ??
      (() => {
        throw new Error('no fixture identity');
      }),
    publishers: env.fixturePublishers ?? [],
  });
  return { port: fx, fixture: fx };
}
