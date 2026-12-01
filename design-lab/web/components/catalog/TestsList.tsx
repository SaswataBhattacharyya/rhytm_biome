'use client';

import Link from 'next/link';
import type { TestType } from '@rb-lab/shared';
import { FAMILY_ACCENT, buildStorefrontTests, formatINR, isPurchasable } from '@rb-lab/shared';
import { ListSkeleton, ReadError } from './CatalogBits';
import { useCatalog, useCatalogRead } from './CatalogContext';
import { KitCardMedia } from './KitMedia';
import { TestFeatures } from './TestFeatures';

/** `initial`: published tests the server read from the same public source (Relay 15). */
export function TestsList({ initial }: { initial?: TestType[] } = {}) {
  const { withReview, previewTests } = useCatalog();
  const [state, retry] = useCatalogRead((s) => s.listTests(), 'tests', initial);
  const entries = state.s === 'ok' ? buildStorefrontTests(state.data, { preview: previewTests }) : [];
  return (
    <section aria-labelledby="tests-title" className="catalog-section">
      <h1 id="tests-title">Microbiome tests</h1>
      <div aria-live="polite">
        {state.s === 'loading' ? <ListSkeleton rows={3} label="Loading tests…" /> : null}
        {state.s === 'error' ? <ReadError message={state.message} onRetry={retry} what="tests" /> : null}
        {state.s === 'ok' && entries.length === 0 ? (
          <p className="catalog-empty-text" role="status">
            No tests are published yet. Check back soon.
          </p>
        ) : null}
        {entries.length ? (
          <ul className="test-grid" aria-label="Tests">
            {entries.map((e) => (
              <li key={e.id}>
                <Link
                  href={withReview(`/tests/${encodeURIComponent(e.id)}`)}
                  className="test-card"
                  aria-labelledby={`test-title-${e.id}`}
                  aria-describedby={`test-price-${e.id}`}
                  data-family={e.family ?? undefined}
                  data-preview-only={e.previewOnly || undefined}
                  style={e.family ? { ['--test-accent' as string]: FAMILY_ACCENT[e.family] } : undefined}
                >
                  <KitCardMedia media={e.media} />
                  <div className="tc-body">
                    <span className="tc-title" id={`test-title-${e.id}`}>{e.title}</span>
                    <TestFeatures features={e.presentation?.features ?? [{ kind: 'specimen', label: e.specimen }]} limit={3} />
                    <span className="tc-foot">
                      <span className="tc-price" id={`test-price-${e.id}`}>{isPurchasable(e) && e.price_paise !== null ? formatINR(e.price_paise) : e.previewOnly ? 'Not on sale yet' : 'Kit unavailable'}</span>
                      <span className="tc-link">View test</span>
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <p className="catalog-crosslink">
        <Link className="btn btn-secondary" href={withReview('/products')}>Browse Products</Link>
      </p>
    </section>
  );
}
