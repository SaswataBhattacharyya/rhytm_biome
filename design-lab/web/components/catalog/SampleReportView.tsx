'use client';

/**
 * Optional sample-report viewer (Relay 12). Shows the clearly labelled
 * synthetic sample layout for a test, with its PDF when one exists. Never a
 * real or private report. Every state links back to the matching test (or
 * All tests when the test itself isn't available).
 */
import Link from 'next/link';
import { useEffect } from 'react';
import { SAMPLE_PDF_PATH, findStorefrontTest, includesTestIntro, isPreviewTestId, syntheticSample } from '@rb-lab/shared';
import { TestMotion } from '../TestMotion';
import { BackLink } from '../BackLink';
import { ListSkeleton, NotFound, ReadError } from './CatalogBits';
import { useCatalog, useCatalogRead } from './CatalogContext';

export function SampleReportView({ id, detailHref }: { id: string; detailHref: string }) {
  const { source, withReview, previewTests } = useCatalog();
  const previewRoute = isPreviewTestId(id);
  const [state, retry] = useCatalogRead(previewRoute ? null : (s) => s.getTest(id), `sample:${id}`);
  const entry = previewRoute
    ? findStorefrontTest(null, id, { preview: previewTests })
    : state.s === 'ok'
      ? findStorefrontTest(state.data, id, { preview: previewTests })
      : null;
  const sample = entry?.family ? syntheticSample(entry.family) : null;
  const pdf = entry?.family ? SAMPLE_PDF_PATH[entry.family] : undefined;
  const testHref = withReview(detailHref);

  useEffect(() => {
    if (entry) document.title = `Sample report · ${entry.title} — Rhythm Biome`;
  }, [entry?.title]); // eslint-disable-line react-hooks/exhaustive-deps

  const loading = !previewRoute && (state.s === 'loading' || !source);
  if (previewRoute ? !!source && !entry : state.s === 'ok' && !entry) {
    return <NotFound what="test" href={withReview('/tests')} back="See all tests" />;
  }
  if (loading || !source) {
    return (
      <>
        <BackLink href={testHref}>Back to the test</BackLink>
        <ListSkeleton rows={3} label="Loading sample report…" />
      </>
    );
  }
  if (!previewRoute && state.s === 'error') {
    return (
      <>
        <BackLink href={testHref}>Back to the test</BackLink>
        <ReadError message={state.message} onRetry={retry} what="this test" />
      </>
    );
  }
  if (!entry) return null;
  if (!sample) {
    return (
      <article className="catalog-detail">
        <BackLink href={testHref}>{`Back to ${entry.title}`}</BackLink>
        <div className="catalog-empty" role="status">
          <h1>Sample report not available yet</h1>
          <p className="lede">An approved sample for this test will be added before launch.</p>
          <div className="cart-actions">
            <Link href={testHref} className="btn btn-primary">
              Back to the test
            </Link>
            <Link href={withReview('/tests')} className="btn btn-secondary">
              All tests
            </Link>
          </div>
        </div>
      </article>
    );
  }
  return (
    <article className="catalog-detail sample-report">
      <BackLink href={testHref}>{`Back to ${entry.title}`}</BackLink>
      <p className="eyebrow">Sample report</p>
      {includesTestIntro('report') && <TestMotion family={entry.family} entry="report" />}
      <h1>{sample.title}</h1>
      <p className="sample-notice" role="note">
        <strong>Synthetic sample.</strong> {sample.notice}
      </p>
      <div className="sample-sheet">
        {sample.sections.map((s) => (
          <section key={s.heading} className="sample-part">
            <h2>{s.heading}</h2>
            <p>{s.body}</p>
          </section>
        ))}
      </div>
      <div className="cart-actions">
        {pdf ? (
          <a href={pdf} download className="btn btn-secondary">
            Download sample report (PDF)
          </a>
        ) : null}
        <Link href={testHref} className="btn btn-primary">
          Back to the test
        </Link>
      </div>
    </article>
  );
}
