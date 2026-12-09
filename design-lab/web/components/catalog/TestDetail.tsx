'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { TestType } from '@rb-lab/shared';
import {
  FAMILY_ACCENT,
  SAMPLE_PDF_PATH,
  findStorefrontTest,
  formatINR,
  includesTestIntro,
  isReportFamily,
  isPreviewTestId,
  isPurchasable,
  isSectionVisible,
  spokenINR,
  testDetailSections,
  visibleSections,
  type StorefrontTest,
} from '@rb-lab/shared';
import { AddToCart, usePageIntent } from '../cart/AddToCart';
import { TestMotion } from '../TestMotion';
import { BackLink } from '../BackLink';
import { kitGalleryMedia } from '../../lib/kitGalleryMedia';
import { ListSkeleton, NotFound, ReadError } from './CatalogBits';
import { GALLERY_PREVIEW_MEDIA, itemSlides, MediaCarousel, useGalleryPreview } from './MediaCarousel';
import { useCatalog, useCatalogRead } from './CatalogContext';
import { COUPLES_KIT_ID, SCALP_KIT_ID } from '@rb-lab/shared/src/catalog/journey-fixture';
import { TestFeatures } from './TestFeatures';

/** `initial`: the published record the server already read for this route (Relay 15); `null` = not found. */
export function TestDetail({ id, initial, origin, journeySlug, marketplaceSource }: { id: string; initial?: TestType | null; origin?: { href: string; query: string }; journeySlug?: string; marketplaceSource?: 'marketplace' | 'marketplace-kits' }) {
  const { source, hidden, withReview, previewTests } = useCatalog();
  const previewRoute = isPreviewTestId(id);
  const [state, retry] = useCatalogRead(previewRoute ? null : (s) => s.getTest(id), `test:${id}`, previewRoute ? undefined : initial);
  const entry: StorefrontTest | null = previewRoute
    ? findStorefrontTest(null, id, { preview: previewTests })
    : state.s === 'ok'
      ? findStorefrontTest(state.data, id, { preview: previewTests })
      : null;
  const [intent, clearIntent] = usePageIntent((i) => i.item.kind === 'test' && i.item.subject_id === id);
  const [kitId, setKitId] = useState<string | null>(null);
  const galleryPreview = useGalleryPreview();
  const media = entry?.test ? kitGalleryMedia(entry.title, entry.media, journeySlug) : entry?.media ?? [];

  useEffect(() => {
    if (entry) document.title = `${entry.title} — Rhythm Biome`;
  }, [entry?.title]); // eslint-disable-line react-hooks/exhaustive-deps

  const loading = !previewRoute && (state.s === 'loading' || !source);
  const missing = previewRoute ? !!source && !entry : state.s === 'ok' && !entry;
  const backHref = withReview(origin?.href ?? (marketplaceSource ? (marketplaceSource === 'marketplace-kits' ? '/marketplace?category=kits' : '/marketplace') : '/tests'));
  const backLabel = origin ? 'Back to journey' : marketplaceSource ? 'Back to Marketplace' : 'All tests';
  const returnQuery = origin?.query ?? (marketplaceSource ? `?from=${marketplaceSource}` : '');
  if (missing) return <NotFound what="test" href={backHref} back={backLabel} />;

  const p = entry?.presentation ?? null;
  const features = p?.features ?? (entry ? [{ kind: 'specimen' as const, label: entry.specimen }] : []);
  const kits = entry?.test?.kit_available === false ? [] : p?.kits ?? [];
  const kit = kits.find((k) => k.id === kitId) ?? kits[0] ?? null;
  const buy = entry ? isPurchasable(entry) : false;
  const samplePdf = entry?.family ? SAMPLE_PDF_PATH[entry.family] : undefined;
  const showSample = !!p && isSectionVisible('test.sample_report', hidden);
  // Relay 24: About this kit → What's inside → How to collect and return; empty sections are omitted.
  const sections = entry?.test
    ? visibleSections(testDetailSections(entry.test), hidden).filter((sec) => sec.id !== 'specimen' || entry.test?.eligibility_summary?.trim())
    : [];
  const about = sections.find((sec) => sec.id === 'about');
  const couples = entry?.id === COUPLES_KIT_ID;
  const scalp = entry?.id === SCALP_KIT_ID;
  const domain = entry?.test?.domain;
  const paletteFamily = entry?.family ?? (isReportFamily(domain) ? domain : null);
  const scalpPalette = scalp || (domain === 'skin' && entry?.specimen.trim().toLowerCase() === 'scalp swab');
  const packNote = couples
    ? 'Two sample packs, one for each partner. Read the instructions for your assigned sample before collecting it.'
    : scalp ? 'A home collection pack for a scalp swab. Check the kit guide before collecting your sample.' : null;
  const collectSteps = p?.howItWorks.slice(1, 3) ?? (packNote ? [
    { title: 'Collect at home', body: couples
      ? 'Each partner follows the collection and labelling instructions for their own sample.'
      : 'Use the swab and follow the collection and labelling instructions in the kit guide.' },
    { title: 'Return your sample', body: 'Use the return instructions in the kit to send the sample for testing.' },
  ] : []);
  const instructionsInKit = !!kit?.contents.some((c) => /instructions/i.test(c));

  return (
    <article
      className="catalog-detail test-detail"
      data-kit-palette={scalpPalette ? 'scalp' : undefined}
      aria-busy={loading}
      style={paletteFamily ? { ['--test-accent' as string]: FAMILY_ACCENT[paletteFamily] } : undefined}
    >
      <BackLink href={backHref}>{backLabel}</BackLink>
      {loading ? <ListSkeleton rows={3} label="Loading test…" /> : null}
      {!previewRoute && state.s === 'error' ? <ReadError message={state.message} onRetry={retry} what="this test" /> : null}
      {entry ? (
        <>
          <div className="product-layout">
            <MediaCarousel
              slides={itemSlides(galleryPreview ? [...media, ...GALLERY_PREVIEW_MEDIA] : media, entry.title)}
              label={`${entry.title} images`}
              itemCaption={false}
            />
            <header className="detail-head">
              {includesTestIntro('catalogue') && <TestMotion family={entry.family} entry="catalogue" />}
              <h1>{entry.title}</h1>
              <TestFeatures features={features} />
              {/* Relay 31: quiet guide link on every kit (combos open their solution, which has one). */}
              <Link className="editorial-link" href="/how-it-works"><span>How it works</span></Link>

              {kits.length > 1 ? (
                <fieldset className="kit-choice">
                  <legend>Choose a kit</legend>
                  {kits.map((k) => (
                    <label key={k.id} className="kit-option" data-checked={kit?.id === k.id || undefined}>
                      <input type="radio" name="kit" value={k.id} checked={kit?.id === k.id} onChange={() => setKitId(k.id)} />
                      <span className="ko-text">
                        <span className="ko-label">{k.label}</span>
                        <span className="ko-summary">{k.summary}</span>
                      </span>
                    </label>
                  ))}
                </fieldset>
              ) : null}

              <div className="price-row">
                {buy && entry.test ? (
                  <>
                    <p className="detail-price" aria-label={`Price ${spokenINR(entry.test.price_paise)}`}>
                      {formatINR(entry.test.price_paise)}
                    </p>
                    <AddToCart
                      item={{ kind: 'test', subject_id: entry.test.id, title: entry.test.title }}
                      label="Add kit to cart"
                      returnTo={withReview(`/tests/${entry.test.id}${returnQuery}`)}
                      intent={intent}
                      clearIntent={clearIntent}
                    />
                  </>
                ) : (
                  <p className="kit-unavailable">{entry.previewOnly ? 'Not on sale yet' : 'Kit unavailable'}</p>
                )}
              </div>
            </header>
          </div>

          {about?.body ? (
            <section className="detail-section" aria-labelledby="sec-about" data-section={about.key ?? about.id}>
              <h2 id="sec-about">About this kit</h2>
              <p>{about.body}</p>
            </section>
          ) : null}

          {kit?.contents.length || packNote ? (
            <section className="detail-section detail-panel" aria-labelledby="sec-kit">
              <h2 id="sec-kit">What’s inside{kits.length > 1 ? ` the ${kit.label.toLowerCase()}` : ''}</h2>
              {kit?.contents.length ? <ul className="kit-contents">
                {kit.contents.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul> : <p>{packNote}</p>}
            </section>
          ) : null}

          {collectSteps.length ? (
            <section className="detail-section" aria-labelledby="sec-how">
              <h2 id="sec-how">How to collect and return your sample</h2>
              <ol className="how-steps">
                {collectSteps.map((s, i) => (
                  <li key={s.title}>
                    <span className="hs-num" aria-hidden="true">
                      {i + 1}
                    </span>
                    <span className="hs-text">
                      <span className="hs-title">{s.title}</span>
                      <span className="hs-body">{s.body}</span>
                    </span>
                  </li>
                ))}
              </ol>
              {instructionsInKit ? <p className="detail-note">Your kit includes the full illustrated instructions.</p> : null}
            </section>
          ) : null}

          {sections.filter((sec) => sec.id !== 'about').map((sec) => (
            <section key={sec.id} className="detail-section" aria-labelledby={`sec-${sec.id}`} data-section={sec.key ?? sec.id}>
              <h2 id={`sec-${sec.id}`}>{sec.id === 'specimen' ? 'Eligibility' : sec.title}</h2>
              {sec.body ? <p>{sec.body}</p> : null}
              {sec.id === 'specimen' ? <p>{entry.test?.eligibility_summary}</p> : null}
            </section>
          ))}

          {p ? (
            <section className="detail-section" aria-labelledby="sec-facts">
              <h2 id="sec-facts">Who it’s for and timing</h2>
              <dl className="detail-facts">
                <div>
                  <dt>Who it’s for</dt>
                  <dd>{p.whoFor}</dd>
                </div>
                <div>
                  <dt>Turnaround</dt>
                  <dd>{p.turnaround}</dd>
                </div>
              </dl>
            </section>
          ) : null}

          {showSample && p ? (
            <section className="detail-section sample-slot" aria-labelledby="sec-sample" data-section="test.sample_report">
              <h2 id="sec-sample">Sample report</h2>
              {p.sample.kind === 'synthetic' ? (
                <>
                  <p>Illustrative report with sample results.</p>
                  <div className="cart-actions">
                    <Link href={withReview(`/tests/${encodeURIComponent(entry.id)}/sample${returnQuery}`)} className="btn btn-secondary">
                      View sample report
                    </Link>
                    {samplePdf ? (
                      <a href={samplePdf} download className="btn btn-quiet">
                        Download sample report (PDF)
                      </a>
                    ) : null}
                  </div>
                </>
              ) : (
                <p>Sample report unavailable.</p>
              )}
            </section>
          ) : null}
        </>
      ) : null}
    </article>
  );
}
