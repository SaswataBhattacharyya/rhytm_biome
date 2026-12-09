import { BackLink } from '../../../components/BackLink';
import { CatalogShell } from '../../../components/catalog/CatalogShell';

export default function NotFound() {
  return (
    <CatalogShell>
      <BackLink href="/journeys">Our Solutions</BackLink>
      <h1>Journey unavailable</h1>
    </CatalogShell>
  );
}
