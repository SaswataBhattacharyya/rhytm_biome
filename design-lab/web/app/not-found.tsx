import Link from 'next/link';
import { CatalogShell } from '../components/catalog/CatalogShell';

export default function NotFound() {
  return (
    <CatalogShell>
      <h1>Page not found</h1>
      <p><Link href="/" className="btn btn-primary">Back to home</Link></p>
    </CatalogShell>
  );
}
