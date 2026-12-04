'use client';

import { isLegacyFixtureBundle, productGalleryMedia } from '../../lib/productGalleryMedia';
import Link from 'next/link';
import { FAMILY_LABEL, formatINR, fromPrice, spokenINR, type Product } from '@rb-lab/shared';
import { ListSkeleton, ReadError } from './CatalogBits';
import { useCatalog, useCatalogRead } from './CatalogContext';
import { CardMedia } from './ProductMedia';
import { GALLERY_PREVIEW_MEDIA, useGalleryPreview } from './MediaCarousel';
import { MarketCardActions } from './MarketCardActions';

/** `initial`: published products the server read from the same public source (Relay 15). */
export function ProductsList({ initial, marketplace = false, marketplaceFilter }: { initial?: Product[]; marketplace?: boolean; marketplaceFilter?: 'kits' | 'products' } = {}) {
  const { withReview } = useCatalog();
  const [state, retry] = useCatalogRead((s) => s.listProducts(), 'products', initial);
  const galleryPreview = useGalleryPreview();
  const products = state.s === 'ok' ? state.data.filter((product) => !marketplace || (fromPrice(product) !== null && !isLegacyFixtureBundle(product))) : [];
  return (
    <section aria-labelledby="products-title" className="catalog-section">
      {marketplace ? <h2 id="products-title">Products</h2> : <h1 id="products-title">Products</h1>}
      <div aria-live="polite">
        {state.s === 'loading' ? <ListSkeleton rows={3} label="Loading products…" /> : null}
        {state.s === 'error' ? <ReadError message={state.message} onRetry={retry} what="products" /> : null}
        {state.s === 'ok' && products.length === 0 ? (
          <p className="catalog-empty-text" role="status">
            {marketplace ? 'No products are available right now.' : 'No products are published yet. Check back soon.'}
          </p>
        ) : null}
        {state.s === 'ok' && products.length ? (
          <ul className={`product-grid${marketplace ? ' market-grid' : ''}`} aria-label="Products">
            {products.map((p) => {
              const fp = fromPrice(p);
              const media = productGalleryMedia(p);
              const href = withReview(`/products/${encodeURIComponent(p.slug)}${marketplace ? `?from=marketplace${marketplaceFilter ? `-${marketplaceFilter}` : ''}` : ''}`);
              const priceText = fp ? `${fp.several ? 'From ' : ''}${formatINR(fp.paise)}` : 'Unavailable';
              const priceLabel = fp ? `${fp.several ? 'From ' : ''}${spokenINR(fp.paise)}` : 'Unavailable';
              if (marketplace) {
                // Relay 22: add directly only when one size is on sale; otherwise choose it on Details.
                const onSale = p.skus.filter((s) => s.available);
                const only = onSale.length === 1 ? onSale[0] : null;
                return (
                  <li key={p.id} data-enter="">
                    <article className="product-card market-card" aria-labelledby={`product-title-${p.id}`}>
                      <Link href={href} className="market-card-media" tabIndex={-1} aria-hidden="true">
                        <CardMedia media={galleryPreview ? [...media, ...GALLERY_PREVIEW_MEDIA] : media} title={p.title} />
                      </Link>
                      <div className="card-body">
                        <p className="market-eyebrow">Product{p.category ? ` · ${FAMILY_LABEL[p.category]}` : ''}</p>
                        <h3 className="row-title" id={`product-title-${p.id}`}>
                          <Link href={href} className="editorial-link"><span>{p.title}</span></Link>
                        </h3>
                        {p.skus.length > 1 && (
                          <p className="row-sub">
                            {p.skus.length} sizes{p.skus.some((s) => !s.available) ? ' · some unavailable' : ''}
                          </p>
                        )}
                        <div className="market-foot">
                          <span className="row-price" aria-label={priceLabel}>{priceText}</span>
                          <MarketCardActions
                            title={p.title}
                            href={href}
                            detailsLabel={onSale.length > 1 ? 'Choose size' : 'Details'}
                            item={only ? { kind: 'sku', subject_id: only.id, title: p.title, option_label: only.size_label } : null}
                            returnTo={withReview(`/marketplace${marketplaceFilter ? `?category=${marketplaceFilter}` : ''}`)}
                          />
                        </div>
                      </div>
                    </article>
                  </li>
                );
              }
              return (
                <li key={p.id}>
                  <Link href={href} className="product-card">
                    <CardMedia media={media} title={p.title} />
                    <span className="card-body">
                      <span className="row-title">{p.title}</span>
                      <span className="row-sub">
                        {p.category && `${FAMILY_LABEL[p.category]} · `}
                        {p.skus.length} {p.skus.length === 1 ? 'size' : 'sizes'}
                        {p.skus.some((s) => !s.available) ? ' · some unavailable' : ''}
                      </span>
                      <span className="row-price" aria-label={priceLabel}>{priceText}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>
      {!marketplace && <p className="catalog-crosslink">
        <Link className="btn btn-secondary" href={withReview('/tests')}>Browse Tests</Link>
      </p>}
    </section>
  );
}
