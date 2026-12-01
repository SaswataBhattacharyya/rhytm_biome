import { filtersFromQuery } from '@rb-lab/shared';
import { CopyEditorPage } from '../../../../../../components/admin/CopyEditor';

/**
 * Admin Hub › Catalogue › Products › Edit copy (Relay 16). Private and noindexed
 * (admin layout). The id and the originating list's filters are validated
 * and rebuilt; access is decided by the protected read in the browser.
 */
export const metadata = { title: 'Edit product copy — Admin Hub — Rhythm Biome' };

type Search = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => (typeof v === 'string' ? v : Array.isArray(v) ? v[0] : undefined);

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Search> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const q = new URLSearchParams();
  const search = first(sp.search);
  const status = first(sp.status);
  if (search) q.set('search', search);
  if (status) q.set('status', status);
  return <CopyEditorPage kind="products" id={id} from={filtersFromQuery(q)} />;
}
