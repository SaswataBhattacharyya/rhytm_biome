import { notFound } from 'next/navigation';
import { isCatalogScenario } from '@rb-lab/shared';

/**
 * Connected builds only: a definitive API 404 (`null`) becomes a missing
 * page. A transient failure (`undefined`) renders the usual detail shell so
 * the browser can retry. Review scenarios (`?catalog=`) skip the check.
 * Relay 15: `read` is the request-cached server read shared with metadata.
 */
export async function checkConnectedCatalogueRoute(scenario: string | string[] | undefined, read: () => Promise<unknown>) {
  const apiBase = process.env.NEXT_PUBLIC_RB_API_BASE;
  const selectedScenario = Array.isArray(scenario) ? scenario[0] : scenario;
  if (process.env.NEXT_PUBLIC_RB_CATALOG_SOURCE !== 'api' || !apiBase || isCatalogScenario(selectedScenario)) return;
  const item = await read();
  if (item === null) notFound();
}
