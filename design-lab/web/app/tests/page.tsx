import { BackLink } from '../../components/BackLink';
import { CatalogShell } from '../../components/catalog/CatalogShell';
import { TestsList } from '../../components/catalog/TestsList';

export const metadata = { title: 'Tests — Rhythm Biome' };

export default function Page() {
  return (
    <CatalogShell>
      <BackLink href="/">Back to home</BackLink>
      <TestsList />
    </CatalogShell>
  );
}
