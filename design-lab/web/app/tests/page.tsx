import { BackLink } from '../../components/BackLink';
import { CatalogShell } from '../../components/catalog/CatalogShell';
import { TestsList } from '../../components/catalog/TestsList';
import { PAGE_COPY, publicPage } from '../../lib/seo';
import { readTests } from '../../lib/serverCatalogue';

export const metadata = publicPage(PAGE_COPY.tests);

/** Cache the fixture. Connected reads use the current public catalogue. */
export const revalidate = 300;

export default async function Page() {
  // Same public source as the browser. On failure the list loads client-side as before.
  const tests = await readTests();
  return (
    <CatalogShell>
      <BackLink href="/">Back to home</BackLink>
      <TestsList initial={tests} />
    </CatalogShell>
  );
}
