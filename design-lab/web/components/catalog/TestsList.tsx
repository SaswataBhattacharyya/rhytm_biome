'use client';

import Link from 'next/link';
import { COUPLES_KIT_ID } from '@rb-lab/shared/src/catalog/journey-fixture';
import type { Media, TestType } from '@rb-lab/shared';
import { FAMILY_ACCENT, FAMILY_LABEL, buildStorefrontTests, formatINR, isPurchasable } from '@rb-lab/shared';
import { kitGalleryMedia } from '../../lib/kitGalleryMedia';
import { ListSkeleton, ReadError } from './CatalogBits';
import { useCatalog, useCatalogRead } from './CatalogContext';
import { KitCardMedia } from './KitMedia';
import { GALLERY_PREVIEW_MEDIA, useGalleryPreview } from './MediaCarousel';
import { CardMedia, mediaSrc } from './ProductMedia';
import { MarketCardActions } from './MarketCardActions';
import { TestFeatures } from './TestFeatures';

/** `initial`: published tests the server read from the same public source (Relay 15). */
export function TestsList({ initial, marketplace = false, marketplaceFilter }: { initial?: TestType[]; marketplace?: boolean; marketplaceFilter?: 'kits' | 'products' } = {}) {
  const { withReview, previewTests } = useCatalog();
  const [state, retry] = useCatalogRead((s) => s.listTests(), 'tests', initial);
  const entries = state.s === 'ok' ? buildStorefrontTests(state.data, { preview: previewTests && !marketplace }) : [];
  const galleryPreview = useGalleryPreview();
  const displayed = entries.filter((entry) => entry.id !== COUPLES_KIT_ID && (!marketplace || isPurchasable(entry)));
  return (
    <section aria-labelledby="tests-title" className="catalog-section">
      {marketplace ? <h2 id="tests-title">Kits</h2> : <h1 id="tests-title">Microbiome tests</h1>}
      <div aria-live="polite">
        {state.s === 'loading' ? <ListSkeleton rows={3} label="Loading tests…" /> : null}
        {state.s === 'error' ? <ReadError message={state.message} onRetry={retry} what="tests" /> : null}
        {state.s === 'ok' && displayed.length === 0 ? (
          <p className="catalog-empty-text" role="status">
            {marketplace ? 'No kits are available right now.' : 'No tests are published yet. Check back soon.'}
          </p>
        ) : null}
        {displayed.length ? (
          <ul className={`test-grid${marketplace ? ' market-grid' : ''}`} aria-label="Tests">
            {displayed.map((e) => {
              const href = withReview(`/tests/${encodeURIComponent(e.id)}${marketplace ? `?from=marketplace${marketplaceFilter ? `-${marketplaceFilter}` : ''}` : ''}`);
              const accent = e.family ? { ['--test-accent' as string]: FAMILY_ACCENT[e.family] } : undefined;
              const price = isPurchasable(e) && e.price_paise !== null ? formatINR(e.price_paise) : e.previewOnly ? 'Not on sale yet' : 'Kit unavailable';
              const media = e.test ? kitGalleryMedia(e.title, e.media) : e.media;
              if (marketplace) {
                // Relay 22: separate Details and Add to cart; the title is the item link.
                return (
                  <li key={e.id} data-enter="">
                    <article className="test-card market-card" aria-labelledby={`test-title-${e.id}`} data-family={e.family ?? undefined} style={accent}>
                      <Link href={href} className="market-card-media" tabIndex={-1} aria-hidden="true">
                        <MarketKitMedia media={galleryPreview ? [...media, ...GALLERY_PREVIEW_MEDIA] : media} title={e.title} />
                      </Link>
                      <div className="tc-body">
                        <p className="market-eyebrow">Kit{e.family ? ` · ${FAMILY_LABEL[e.family]}` : ''}</p>
                        <h3 className="tc-title" id={`test-title-${e.id}`}>
                          <Link href={href} className="editorial-link"><span>{e.title}</span></Link>
                        </h3>
                        <TestFeatures features={e.presentation?.features ?? [{ kind: 'specimen', label: e.specimen }]} limit={2} />
                        <div className="market-foot">
                          <span className="tc-price" id={`test-price-${e.id}`}>{price}</span>
                          <MarketCardActions
                            title={e.title}
                            href={href}
                            item={isPurchasable(e) && e.test ? { kind: 'test', subject_id: e.test.id, title: e.test.title } : null}
                            returnTo={withReview(`/marketplace${marketplaceFilter ? `?category=${marketplaceFilter}` : ''}`)}
                          />
                        </div>
                      </div>
                    </article>
                  </li>
                );
              }
              return (
                <li key={e.id}>
                  <Link
                    href={href}
                    className="test-card"
                    aria-labelledby={`test-title-${e.id}`}
                    aria-describedby={`test-price-${e.id}`}
                    data-family={e.family ?? undefined}
                    data-preview-only={e.previewOnly || undefined}
                    style={accent}
                  >
                    <KitCardMedia media={media} />
                    <div className="tc-body">
                      <span className="tc-title" id={`test-title-${e.id}`}>{e.title}</span>
                      <TestFeatures features={e.presentation?.features ?? [{ kind: 'specimen', label: e.specimen }]} limit={3} />
                      <span className="tc-foot">
                        <span className="tc-price" id={`test-price-${e.id}`}>{price}</span>
                        <span className="tc-link">View test</span>
                      </span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>
      {!marketplace && <p className="catalog-crosslink">
        <Link className="btn btn-secondary" href={withReview('/products')}>Browse Products</Link>
      </p>}
    </section>
  );
}

/** Relay 24: a kit with several images gets the same hover preview as product cards; one image or none stays a still. */
function MarketKitMedia({ media, title }: { media: Media[]; title: string }) {
  return media.filter((m) => mediaSrc(m.url)).length > 1 ? <CardMedia media={media} title={title} /> : <KitCardMedia media={media} />;
}
