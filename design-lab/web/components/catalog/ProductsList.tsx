'use client';

import Link from 'next/link';
import { FAMILY_LABEL, formatINR, fromPrice, spokenINR, type Product } from '@rb-lab/shared';
import { ListSkeleton, ReadError } from './CatalogBits';
import { useCatalog, useCatalogRead } from './CatalogContext';
import { CardMedia } from './ProductMedia';

/** `initial`: published products the server read from the same public source (Relay 15). */
export function ProductsList({ initial }: { initial?: Product[] } = {}) {
  const { withReview } = useCatalog();
  const [state, retry] = useCatalogRead((s) => s.listProducts(), 'products', initial);
  return (
    <section aria-labelledby="products-title" className="catalog-section">
      <h1 id="products-title">Products</h1>
      <div aria-live="polite">
        {state.s === 'loading' ? <ListSkeleton rows={3} label="Loading products…" /> : null}
        {state.s === 'error' ? <ReadError message={state.message} onRetry={retry} what="products" /> : null}
        {state.s === 'ok' && state.data.length === 0 ? (
          <p className="catalog-empty-text" role="status">
            No products are published yet. Check back soon.
          </p>
        ) : null}
        {state.s === 'ok' && state.data.length ? (
          <ul className="product-grid" aria-label="Products">
            {state.data.map((p) => {
              const fp = fromPrice(p);
              return (
                <li key={p.id}>
                  <Link href={withReview(`/products/${encodeURIComponent(p.slug)}`)} className="product-card">
                    <CardMedia media={p.media} title={p.title} />
                    <span className="card-body">
                      <span className="row-title">{p.title}</span>
                      <span className="row-sub">
                        {p.category && `${FAMILY_LABEL[p.category]} · `}
                        {p.skus.length} {p.skus.length === 1 ? 'size' : 'sizes'}
                        {p.skus.some((s) => !s.available) ? ' · some unavailable' : ''}
                      </span>
                      <span className="row-price" aria-label={fp ? `${fp.several ? 'From ' : ''}${spokenINR(fp.paise)}` : 'Unavailable'}>
                        {fp ? `${fp.several ? 'From ' : ''}${formatINR(fp.paise)}` : 'Unavailable'}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>
      <p className="catalog-crosslink">
        <Link className="btn btn-secondary" href={withReview('/tests')}>Browse Tests</Link>
      </p>
    </section>
  );
}
