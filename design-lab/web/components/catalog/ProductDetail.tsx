'use client';

import Link from 'next/link';

import { productGalleryMedia } from '../../lib/productGalleryMedia';
import { useEffect, useState } from 'react';
import { defaultSku, formatINR, productDetailSections, skuLabel, spokenINR, visibleSections, type Product } from '@rb-lab/shared';
import { AddToCart, usePageIntent } from '../cart/AddToCart';
import { BackLink } from '../BackLink';
import { ListSkeleton, NotFound, ReadError } from './CatalogBits';
import { useCatalog, useCatalogRead } from './CatalogContext';
import { GALLERY_PREVIEW_MEDIA, itemSlides, MediaCarousel, useGalleryPreview } from './MediaCarousel';
import { ProductReviews } from '../trust/ProductReviews';
import { JOURNEY_BUNDLES } from '@rb-lab/shared/src/storefront/journeys';

const PRODUCT_FORMATS: Readonly<Record<string, string>> = {
  'rhythm-intimate-gel': 'External Intimate Care in the selected pack size.',
  'clear-gel': 'Skincare gel in the pack size you select.',
  'move-sachet': 'Move sachets in the pack size you select.',
  'protein-pair-sachet': 'Protein Pair sachets in the pack size you select.',
  'scalp-reset-serum': 'Scalp care serum in the pack size you select.',
  'l-plantarum-chicory-fiber': 'One bottle of L-plantarum and Chicory Fiber.',
  'very-dry-skin-cream': 'One jar of Very Dry Skin Cream.',
  'general-maintenance': 'One General Maintenance pump bottle.',
  'saccharomyces-boulardii': 'One bottle of Saccharomyces boulardii.',
  'skin-care': 'One tube of Skin Care.',
  'phgg-resistant-dextrin': 'One pack of PHGG and Resistant Dextrin sachets.',
};
const JOURNEY_BUNDLE_SLUGS = new Set(Object.keys(JOURNEY_BUNDLES).map((key) => `${key}-bundle`));

/** `initial`: the published record the server already read for this route (Relay 15); `null` = not found. */
export function ProductDetail({ slug, initial, origin, marketplaceSource }: { slug: string; initial?: Product | null; origin?: { href: string; query: string }; marketplaceSource?: 'marketplace' | 'marketplace-products' }) {
  const { hidden, withReview } = useCatalog();
  const [state, retry] = useCatalogRead((s) => s.getProduct(slug), `product:${slug}`, initial);
  const product = state.s === 'ok' ? state.data : null;
  const [skuId, setSkuId] = useState<string | null>(null);
  const galleryPreview = useGalleryPreview();
  // A selection saved before sign-in comes back with the customer (confirmed once).
  const [intent, clearIntent] = usePageIntent((i) => i.item.kind === 'sku');
  useEffect(() => {
    setSkuId(product ? defaultSku(product)?.id ?? null : null);
    if (product) document.title = `${product.title} — Rhythm Biome`;
  }, [product]);
  useEffect(() => {
    const saved = intent && product?.skus.find((s) => s.id === intent.item.subject_id && s.available);
    if (saved) setSkuId(saved.id);
  }, [product, intent]);

  const backHref = withReview(origin?.href ?? (marketplaceSource ? (marketplaceSource === 'marketplace-products' ? '/marketplace?category=products' : '/marketplace') : '/products'));
  const backLabel = origin ? 'Back to journey' : marketplaceSource ? 'Back to Marketplace' : 'All products';
  const returnQuery = origin?.query ?? (marketplaceSource ? `?from=${marketplaceSource}` : '');
  if (state.s === 'ok' && !product) return <NotFound what="product" href={backHref} back={backLabel} />;
  const sku = product?.skus.find((s) => s.id === skuId) ?? null;
  const isBundle = JOURNEY_BUNDLE_SLUGS.has(slug);
  const format = PRODUCT_FORMATS[slug];
  const media = product ? productGalleryMedia(product) : [];
  return (
    <article className="catalog-detail product-detail" data-product={slug} aria-busy={state.s === 'loading'}>
      <BackLink href={backHref}>{backLabel}</BackLink>
      {state.s === 'loading' ? <ListSkeleton rows={3} label="Loading product…" /> : null}
      {state.s === 'error' ? <ReadError message={state.message} onRetry={retry} what="this product" /> : null}
      {product ? (
        <div className="product-layout">
          <MediaCarousel
            slides={itemSlides(galleryPreview ? [...media, ...GALLERY_PREVIEW_MEDIA] : media, product.title)}
            label={`${product.title} images`}
            itemCaption={false}
          />
          <div className="product-info">
            <header className="detail-head">
              <h1>{product.title}</h1>
              {/* Relay 31: quiet guide link on every product. */}
              <Link className="editorial-link" href="/how-it-works"><span>How it works</span></Link>
              <p className="detail-price" aria-live="polite" aria-label={sku?.available ? `Price ${spokenINR(sku.price_paise)} for ${skuLabel(sku)}` : 'Selected size unavailable'}>
                {sku?.available ? formatINR(sku.price_paise) : 'Unavailable'}
              </p>
            </header>
            {product.skus.length ? (
              <fieldset className="size-picker">
                <legend>Size</legend>
                {product.skus.map((s) => (
                  <label key={s.id} className="size-option" data-unavailable={!s.available || undefined}>
                    <input
                      type="radio"
                      name="sku"
                      value={s.id}
                      checked={s.id === skuId}
                      disabled={!s.available}
                      onChange={() => setSkuId(s.id)}
                      aria-describedby={!s.available ? `unavail-${s.id}` : undefined}
                    />
                    <span className="size-name">
                      {skuLabel(s)} <span className="size-format">{s.format}</span>
                    </span>
                    {s.available ? (
                      <span className="size-price">{formatINR(s.price_paise)}</span>
                    ) : (
                      <span className="size-unavailable" id={`unavail-${s.id}`}>
                        Unavailable
                      </span>
                    )}
                  </label>
                ))}
              </fieldset>
            ) : null}
            <AddToCart
              item={sku?.available ? { kind: 'sku', subject_id: sku.id, title: product.title, option_label: sku.size_label } : null}
              unavailableReason={product.skus.some((s) => s.available) ? 'This size is unavailable. Choose another size.' : 'No sizes are available right now.'}
              returnTo={withReview(`/products/${product.slug}${returnQuery}`)}
              intent={intent && product.skus.some((s) => s.id === intent.item.subject_id) ? intent : null}
              clearIntent={clearIntent}
            />
            {visibleSections(productDetailSections(product), hidden).map((sec) => (
              <section key={sec.id} className="detail-section detail-panel" aria-labelledby={`sec-${sec.id}`} data-section={sec.key ?? sec.id}>
                <h2 id={`sec-${sec.id}`}>{sec.id === 'about' ? 'About' : sec.title}</h2>
                {sec.body ? <p>{sec.body}</p> : null}
              </section>
            ))}
            {format ? (
              <section className="detail-section detail-panel" aria-labelledby="sec-included">
                <h2 id="sec-included">What’s included</h2>
                <p>{format}</p>
              </section>
            ) : null}
            {format || isBundle ? (
              <section className="detail-section detail-panel" aria-labelledby="sec-use">
                <h2 id="sec-use">When and how to use</h2>
                <p>{isBundle
                  ? 'Read each item’s label for how and when to use it. Follow the directions for each product separately.'
                  : 'Check the directions on the pack before use for timing, instructions and any precautions.'}</p>
              </section>
            ) : null}
          </div>
        </div>
      ) : null}
      {product ? <ProductReviews slug={product.slug} /> : null}
    </article>
  );
}
