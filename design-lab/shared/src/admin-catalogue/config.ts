/**
 * Inventory adapter selection (Relay 14): connected when the catalogue reads
 * the API (same rule as published visibility); otherwise the SYNTHETIC
 * fixture, labelled in the UI and never mixed with connected data.
 */
import { createInventoryFixture, type InventoryFixture } from './fixture';
import { createHttpInventory, type InventoryPort } from './inventory';
import { createCopyFixture, type CopyFixture } from './copyFixture';
import { createHttpCopy, type CopyPort } from './copy';
import type { InventoryItem, InventoryKind } from './inventory';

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

/**
 * Copy editor adapter (Relay 16): connected PUT/GET when the catalogue reads
 * the API; otherwise the SYNTHETIC copy fixture over the synthetic inventory
 * rows. A fixture setting never applies in connected mode: the connected
 * branch ignores every fixture option.
 */

export function selectCopyPort(env: {
  catalogSource?: string;
  apiBase?: string;
  fixtureRows?: Record<InventoryKind, InventoryItem[]>;
  fixtureUserIdFor?: (token: string) => string;
  fixturePublishers?: readonly string[];
}): { port: CopyPort; fixture: CopyFixture | null } {
  if (env.catalogSource === 'api' && env.apiBase) return { port: createHttpCopy({ apiBase: env.apiBase }), fixture: null };
  const fx = createCopyFixture({
    rows: env.fixtureRows ?? { tests: [], kits: [], products: [] },
    userIdFor:
      env.fixtureUserIdFor ??
      (() => {
        throw new Error('no fixture identity');
      }),
    publishers: env.fixturePublishers ?? [],
  });
  return { port: fx, fixture: fx };
}
