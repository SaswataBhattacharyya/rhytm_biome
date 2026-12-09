import Link from 'next/link';
import { PERSONAS, WELLNESS_PROGRAMMES } from '@rb-lab/shared';
import { BackLink } from '../../components/BackLink';
import { JourneyIcon, JourneyImage } from '../../components/catalog/JourneyImage';
import { CatalogShell } from '../../components/catalog/CatalogShell';
import { ComingSoon } from '../../components/ComingSoon';
import { StorefrontReveal } from '../../components/StorefrontReveal';
import { PRIVATE_METADATA } from '../../lib/seo';

export const metadata = { ...PRIVATE_METADATA, title: 'Our Solutions' };

/** CEO review: Scalp keeps its page and purchase flow but is labelled Coming soon. */
const COMING_SOON_SLUGS = new Set(['scalp-health']);

const sections = [
  { id: 'personas', title: 'Choose your persona', journeys: PERSONAS },
  { id: 'wellness', title: 'Wellness programs', journeys: WELLNESS_PROGRAMMES },
];

export default function Page() {
  return (
    <CatalogShell>
      <BackLink href="/">Back to home</BackLink>
      <h1>Our Solutions</h1>
      <nav aria-label="On this page" className="journey-actions">
        {sections.map(({ id, title }) => <a key={id} href={`#${id}`} className="btn btn-secondary">{title}</a>)}
        <a href="#coming-soon" className="btn btn-secondary">Coming soon</a>
      </nav>
      {sections.map(({ id, title, journeys }) => (
        <section key={id} className="journey-section" aria-labelledby={id}>
          <h2 id={id}>{title}</h2>
          <ul className="test-grid journey-grid">
            {journeys.map((journey) => (
              <li key={journey.slug} data-enter="">
                <Link href={`/journeys/${journey.slug}`} className="test-card journey-card" data-journey={journey.slug}>
                  <JourneyImage slug={journey.slug} />
                  <span className="tc-body">
                    <h3 className="tc-title">
                      <JourneyIcon slug={journey.slug} />
                      <span>{journey.title}</span>
                    </h3>
                    {COMING_SOON_SLUGS.has(journey.slug) ? <span className="soon-badge">Coming soon</span> : null}
                    <span>{journey.description}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <ComingSoon className="journey-section" />
      <p><Link className="btn btn-secondary" href="/marketplace">Browse Marketplace</Link></p>
      <StorefrontReveal />
    </CatalogShell>
  );
}
