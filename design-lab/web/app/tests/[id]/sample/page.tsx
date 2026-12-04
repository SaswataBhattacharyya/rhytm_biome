import { CatalogShell } from '../../../../components/catalog/CatalogShell';
import { SampleReportView } from '../../../../components/catalog/SampleReportView';
import { findJourney } from '@rb-lab/shared';

export const metadata = { title: 'Sample report — Rhythm Biome' };

/** Optional synthetic sample-report viewer; always links back to its test (Relay 12). */
export default async function Page({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ journey?: string | string[]; from?: string | string[] }>;
}) {
  const [{ id }, { journey, from }] = await Promise.all([params, searchParams]);
  const query = new URLSearchParams();
  if (typeof journey === 'string' && findJourney(journey)) query.set('journey', journey);
  else if (from === 'marketplace' || from === 'marketplace-kits') query.set('from', from);
  const detailPath = `/tests/${encodeURIComponent(id)}`;
  return (
    <CatalogShell>
      <SampleReportView id={id} detailHref={query.size ? `${detailPath}?${query}` : detailPath} />
    </CatalogShell>
  );
}
