'use client';

/**
 * Tests (Relay 12): equal-size cards for the six report families, merged with
 * the active catalogue (see shared storefront/tests.ts). Each card has the
 * same reserved image slot, a short summary, a few labelled feature icons and
 * the price or a "Not on sale yet" mark. Book a kit and Explore tests land here.
 */
import Link from 'next/link';
import { FAMILY_ACCENT, FAMILY_LABEL, buildStorefrontTests, formatINR, isPurchasable, spokenINR, type StorefrontTest } from '@rb-lab/shared';
import { ListSkeleton, PreviewLabel, ReadError } from './CatalogBits';
import { useCatalog, useCatalogRead } from './CatalogContext';
import { KitCardMedia } from './KitMedia';
import { TestFeatures } from './TestFeatures';

function cardLabel(e: StorefrontTest) {
  const price = isPurchasable(e) && e.price_paise !== null ? spokenINR(e.price_paise) : 'Preview only, not on sale yet';
  return `${e.title}. ${e.summary} ${price}.`;
}

export function TestsList() {
  const { source, withReview, previewTests } = useCatalog();
  const [state, retry] = useCatalogRead((s) => s.listTests(), []);
  const entries = state.s === 'ok' ? buildStorefrontTests(state.data, { preview: previewTests }) : [];
  const anyPreview = entries.some((e) => e.previewOnly);
  return (
    <section aria-labelledby="tests-title" className="catalog-section">
      <p className="eyebrow">Tests</p>
      <h1 id="tests-title">Microbiome tests</h1>
      <p className="lede">Each test has its own page with how it works and the kit it uses.</p>
      <PreviewLabel source={source} />
      {anyPreview ? (
        <p className="test-preview-note" role="note">
          <strong>Synthetic preview.</strong> Tests marked “Preview only” use working labels and can’t be bought yet.
        </p>
      ) : null}
      <div aria-live="polite">
        {state.s === 'loading' ? <ListSkeleton rows={3} /> : null}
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
                  aria-label={cardLabel(e)}
                  data-family={e.family ?? undefined}
                  data-preview-only={e.previewOnly || undefined}
                  style={e.family ? { ['--test-accent' as string]: FAMILY_ACCENT[e.family] } : undefined}
                >
                  <KitCardMedia media={e.media} />
                  <span className="tc-body">
                    <span className="tc-top">
                      <span className="tc-family">{e.family ? FAMILY_LABEL[e.family] : 'Test'}</span>
                      {e.previewOnly ? <span className="tc-tag">Preview only</span> : null}
                    </span>
                    <span className="tc-title">{e.title}</span>
                    <span className="tc-summary">{e.summary}</span>
                    {e.presentation ? <TestFeatures features={e.presentation.features} limit={3} /> : null}
                    <span className="tc-foot">
                      <span className="tc-price">{isPurchasable(e) && e.price_paise !== null ? formatINR(e.price_paise) : 'Not on sale yet'}</span>
                      <span className="tc-link">View test</span>
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <p className="catalog-crosslink">
        Looking for accessories? <Link href={withReview('/products')}>Browse products</Link>
      </p>
    </section>
  );
}
