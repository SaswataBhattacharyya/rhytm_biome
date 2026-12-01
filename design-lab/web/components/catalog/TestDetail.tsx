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
import { ListSkeleton, NotFound, ReadError } from './CatalogBits';
import { KitImage } from './KitMedia';
import { useCatalog, useCatalogRead } from './CatalogContext';
import { TestFeatures } from './TestFeatures';

/** `initial`: the published record the server already read for this route (Relay 15); `null` = not found. */
export function TestDetail({ id, initial }: { id: string; initial?: TestType | null }) {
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

  useEffect(() => {
    if (entry) document.title = `${entry.title} — Rhythm Biome`;
  }, [entry?.title]); // eslint-disable-line react-hooks/exhaustive-deps

  const loading = !previewRoute && (state.s === 'loading' || !source);
  const missing = previewRoute ? !!source && !entry : state.s === 'ok' && !entry;
  if (missing) return <NotFound what="test" href={withReview('/tests')} back="See all tests" />;

  const p = entry?.presentation ?? null;
  const features = p?.features ?? (entry ? [{ kind: 'specimen' as const, label: entry.specimen }] : []);
  const kits = entry?.test?.kit_available === false ? [] : p?.kits ?? [];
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
      {loading ? <ListSkeleton rows={3} label="Loading test…" /> : null}
      {!previewRoute && state.s === 'error' ? <ReadError message={state.message} onRetry={retry} what="this test" /> : null}
      {entry ? (
        <>
          <div className="product-layout">
            <KitImage media={entry.media} title={entry.title} />
            <header className="detail-head">
              {includesTestIntro('catalogue') && <TestMotion family={entry.family} entry="catalogue" />}
              <h1>{entry.title}</h1>
              <TestFeatures features={features} />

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
                      returnTo={withReview(`/tests/${entry.test.id}`)}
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
                      {(buy || i > 0) && <span className="hs-body">{s.body}</span>}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}

          {entry.test
            ? visibleSections(testDetailSections(entry.test), hidden).map((sec) => (
                <section key={sec.id} className="detail-section" aria-labelledby={`sec-${sec.id}`} data-section={sec.key ?? sec.id}>
                  <h2 id={`sec-${sec.id}`}>{sec.id === 'specimen' ? 'Eligibility' : sec.title}</h2>
                  {sec.body ? <p>{sec.body}</p> : null}
                  {sec.id === 'specimen' ? <p>{entry.test?.eligibility_summary}</p> : null}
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
                  <p>Illustrative report with sample results.</p>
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
                <p>Sample report unavailable.</p>
              )}
            </section>
          ) : null}

          <p className="detail-exit">
            <BackLink href={withReview('/tests')}>All tests</BackLink>
          </p>
        </>
      ) : null}
    </article>
  );
}
