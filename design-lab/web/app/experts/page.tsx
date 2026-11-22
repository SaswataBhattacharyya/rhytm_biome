import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CatalogShell } from '../../components/catalog/CatalogShell';
import { ExpertsDirectory } from '../../components/trust/ExpertsDirectory';
import { isTrustVisible, parseHiddenTrust, parseShownTrust } from '../../lib/trust/visibility';

export const metadata: Metadata = { title: 'Experts — Rhythm Biome' };

/**
 * Directly reachable Experts directory; the `experts.directory` capability
 * (off by default, Relay 12) removes the route. A review session can turn it
 * on with `?show=experts.directory`.
 */
export default async function Page({ searchParams }: { searchParams: Promise<{ show?: string | string[]; hide?: string | string[] }> }) {
  const q = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  if (!isTrustVisible('experts.directory', parseHiddenTrust(one(q.hide)), undefined, parseShownTrust(one(q.show)))) notFound();
  return (
    <CatalogShell>
      <ExpertsDirectory />
    </CatalogShell>
  );
}
