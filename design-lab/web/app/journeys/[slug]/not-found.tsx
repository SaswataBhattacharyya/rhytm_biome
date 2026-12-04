import { BackLink } from '../../../components/BackLink';
import { CatalogShell } from '../../../components/catalog/CatalogShell';

export default function NotFound() {
  return (
    <CatalogShell>
      <BackLink href="/journeys">All journeys</BackLink>
      <h1>Journey unavailable</h1>
    </CatalogShell>
  );
}
