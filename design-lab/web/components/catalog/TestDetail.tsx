'use client';

/**
 * Test detail (Relay 07 → 09 → 12). The purchase page for one test, in the
 * order plan 35 takes from the reference kit page: kit image, summary,
 * features, kit choice (or a single kit summary) with the price and Add kit
 * to cart; then what's in the kit, How this test works, specimen and
 * eligibility, and the sample report slot. Preview-only tests show the same
 * page with "not on sale yet" in place of the purchase action and never reach
 * a cart. Every state links back to All tests.
 */
import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  FAMILY_ACCENT,
  FAMILY_LABEL,
  SAMPLE_PDF_PATH,
  findStorefrontTest,
  formatINR,
  isPreviewTestId,
  isPurchasable,
  isSectionVisible,
  spokenINR,
  testDetailSections,
  visibleSections,
  type StorefrontTest,
} from '@rb-lab/shared';
import { AddToCart, usePageIntent } from '../cart/AddToCart';
import { BackLink } from '../BackLink';
import { ListSkeleton, NotFound, PreviewLabel, PurchaseNote, ReadError } from './CatalogBits';
import { KitImage } from './KitMedia';
import { useCatalog, useCatalogRead } from './CatalogContext';
import { TestFeatures } from './TestFeatures';

export function TestDetail({ id }: { id: string }) {
  const { source, hidden, withReview, previewTests } = useCatalog();
  const previewRoute = isPreviewTestId(id);
  const [state, retry] = useCatalogRead(previewRoute ? null : (s) => s.getTest(id), [id]);
  const entry: StorefrontTest | null = previewRoute
    ? findStorefrontTest(null, id, { preview: previewTests })
    : state.s === 'ok'
      ? findStorefrontTest(state.data, id, { preview: previewTests })
      : null;
  const [intent, clearIntent] = usePageIntent((i) => i.item.kind === 'test' && i.item.subject_id === id);
  const [kitId, setKitId] = useState<string | null>(null);

  useEffect(() => {
    if (entry) document.title = `${entry.title} — Rhythm Biome`;
  }, [entry?.title]); // eslint-disable-line react-hooks/exhaustive-deps

  const loading = !previewRoute && (state.s === 'loading' || !source);
  const missing = previewRoute ? !!source && !entry : state.s === 'ok' && !entry;
  if (missing) return <NotFound what="test" href={withReview('/tests')} back="See all tests" />;

  const p = entry?.presentation ?? null;
  const kits = p?.kits ?? [];
  const kit = kits.find((k) => k.id === kitId) ?? kits[0] ?? null;
  const buy = entry ? isPurchasable(entry) : false;
  const samplePdf = entry?.family ? SAMPLE_PDF_PATH[entry.family] : undefined;
  const showSample = !!p && isSectionVisible('test.sample_report', hidden);

  return (
    <article
      className="catalog-detail test-detail"
      aria-busy={loading}
      style={entry?.family ? { ['--test-accent' as string]: FAMILY_ACCENT[entry.family] } : undefined}
    >
      <BackLink href={withReview('/tests')}>All tests</BackLink>
      {loading ? <ListSkeleton rows={3} /> : null}
      {!previewRoute && state.s === 'error' ? <ReadError message={state.message} onRetry={retry} what="this test" /> : null}
      {entry ? (
        <>
          <div className="product-layout">
            <KitImage media={entry.media} title={entry.title} />
            <header className="detail-head">
              <p className="eyebrow">{entry.family ? `${FAMILY_LABEL[entry.family]} test` : 'Test'}</p>
              <h1>{entry.title}</h1>
              <PreviewLabel source={source} />
              {entry.previewOnly ? (
                <p className="test-preview-note" role="note">
                  <strong>Synthetic preview · not on sale yet.</strong> This page uses working labels pending owner review.
                </p>
              ) : p ? (
                <p className="detail-fine">Working labels · test details pending review.</p>
              ) : null}
              <p className="detail-summary">{entry.summary}</p>
              {p ? <TestFeatures features={p.features} /> : null}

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
              ) : kit ? (
                <p className="kit-single">
                  <span className="ks-label">{kit.label}</span> · {kit.summary}
                </p>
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
                      returnTo={withReview(`/tests/${entry.test.id}`)}
                      intent={intent}
                      clearIntent={clearIntent}
                    />
                  </>
                ) : (
                  <p className="kit-unavailable" role="note">
                    <strong>Not on sale yet.</strong> No kit can be ordered for this test in the preview.{' '}
                    <Link href={withReview('/tests')}>See all tests</Link>
                  </p>
                )}
              </div>
              <p className="detail-fact">
                <span>Specimen</span> {entry.specimen}
              </p>
              {buy ? <PurchaseNote /> : null}
            </header>
          </div>

          {kit ? (
            <section className="detail-section" aria-labelledby="sec-kit">
              <h2 id="sec-kit">What’s in the {kit.label.toLowerCase()}</h2>
              <ul className="kit-contents">
                {kit.contents.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </section>
          ) : null}

          {p ? (
            <section className="detail-section" aria-labelledby="sec-how">
              <h2 id="sec-how">How this test works</h2>
              <ol className="how-steps">
                {p.howItWorks.map((s, i) => (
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
            </section>
          ) : null}

          {entry.test
            ? visibleSections(testDetailSections(entry.test), hidden).map((sec) => (
                <section key={sec.id} className="detail-section" aria-labelledby={`sec-${sec.id}`} data-section={sec.key ?? sec.id}>
                  <h2 id={`sec-${sec.id}`}>{sec.title}</h2>
                  {sec.body ? <p>{sec.body}</p> : null}
                  {sec.facts ? (
                    <dl className="detail-facts">
                      {sec.facts.map((f) => (
                        <div key={f.label}>
                          <dt>{f.label}</dt>
                          <dd>{f.value}</dd>
                        </div>
                      ))}
                    </dl>
                  ) : null}
                </section>
              ))
            : null}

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
                  <p>See how a report is laid out. This sample is synthetic and contains no real results.</p>
                  <div className="cart-actions">
                    <Link href={withReview(`/tests/${encodeURIComponent(entry.id)}/sample`)} className="btn btn-secondary">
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
                <p className="sample-unavailable">
                  <strong>Sample report (PDF) not available yet.</strong> An approved sample will be added here before launch.
                </p>
              )}
            </section>
          ) : null}

          <p className="detail-exit">
            <Link href={withReview('/tests')}>See all tests</Link>
          </p>
        </>
      ) : null}
    </article>
  );
}
