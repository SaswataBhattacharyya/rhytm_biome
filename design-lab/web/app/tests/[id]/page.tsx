import type { Metadata } from 'next';
import { isPreviewTestId, journeyOrigin } from '@rb-lab/shared';
import { CatalogShell } from '../../../components/catalog/CatalogShell';
import { TestDetail } from '../../../components/catalog/TestDetail';
import { checkConnectedCatalogueRoute } from '../../../lib/catalogueRoute';
import { testMetadata } from '../../../lib/seo';
import { readHiddenDescriptions, readTest } from '../../../lib/serverCatalogue';

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ catalog?: string | string[]; from?: string | string[]; journey?: string | string[]; option?: string | string[] }> };

/** Title and snippet from the published record; missing, unpublished and preview tests are noindex (Relay 15). */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const [test, hidden] = await Promise.all([readTest(id), readHiddenDescriptions()]);
  return testMetadata({ id, test, preview: isPreviewTestId(id), descriptionHidden: hidden.test });
}

export default async function Page({ params, searchParams }: Props) {
  const [{ id }, { catalog, from, journey, option }] = await Promise.all([params, searchParams]);
  // Preview-only tests (Relay 12) aren't catalogue records; the client decides whether the preview is on.
  // readTest is request-cached, so metadata and this check share one API read.
  const preview = isPreviewTestId(id);
  if (!preview) await checkConnectedCatalogueRoute(catalog, () => readTest(id));
  // Server-render the published record when it was read (same cached read); otherwise the client loads it.
  // A review scenario (?catalog=) always loads client-side.
  const initial = preview || catalog ? undefined : await readTest(id);
  const origin = journeyOrigin(journey, option, from);
  return (
    <CatalogShell>
      <TestDetail id={id} initial={initial} origin={origin} journeySlug={origin && typeof journey === 'string' ? journey : undefined} marketplaceSource={from === 'marketplace' || from === 'marketplace-kits' ? from : undefined} />
    </CatalogShell>
  );
}
