import { CatalogShell } from '../../../../components/catalog/CatalogShell';
import { SampleReportView } from '../../../../components/catalog/SampleReportView';

export const metadata = { title: 'Sample report — Rhythm Biome' };

/** Optional synthetic sample-report viewer; always links back to its test (Relay 12). */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <CatalogShell>
      <SampleReportView id={id} />
    </CatalogShell>
  );
}
