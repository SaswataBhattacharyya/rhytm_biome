/**
 * Shared homepage (premium website plan). The magnifier, drifting lanes and
 * scene runway are gone; the page canvas carries the static theme gradient.
 *
 * Variants supply the featured block through `opening`, which receives the
 * shared hero (the single H1, lede and the Our Solutions / How it works links)
 * so each variant can compose it with its photography. Everything below the
 * feature — ways to start, Coming soon, trust content, learn links and the
 * footer — is shared and keeps its visibility rules.
 */
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ComingSoon } from './ComingSoon';
import { PanelArt } from './PanelArt';
import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';
import { StorefrontReveal } from './StorefrontReveal';
import { HomeTrust } from './trust/HomeTrust';
import { KitFinderCard } from './kitfinder/KitFinder';

const PANELS = [
  { href: '/journeys#personas', art: 'persona', title: 'Choose your persona', description: 'Find a journey that fits your health concerns and lifestyle.', accent: 'var(--accent-vaginal)' },
  { href: '/journeys#wellness', art: 'wellness', title: 'Wellness programs', description: 'Explore gut, vaginal and skin testing with options for follow-up.', accent: 'var(--accent-skin)' },
  { href: '/marketplace', art: 'products', title: 'Marketplace', accent: 'var(--accent-gut)' },
] as const;

/** Target of the variants' “Skip to ways to start” links. */
export const WAYS_TO_START_ID = 'ways-to-start';

export function HomeHero({ level = 1 }: { level?: 1 | 2 }) {
  const Heading = level === 1 ? 'h1' : 'h2';
  return (
    <div className="hero-copy">
      <Heading id={level === 1 ? 'hero-title' : 'promise-title'} data-enter="intro">A lifelong microbiome relationship for every Indian family</Heading>
      <p className="lede" data-enter="intro">
        Get to know your microbiome and follow its rhythm over time.
      </p>
      <div className="hero-actions">
        <Link href="/journeys" className="btn btn-primary btn-large">
          Our Solutions
        </Link>
        <Link href="/how-it-works" className="btn btn-secondary btn-large">
          How it works
        </Link>
      </div>
    </div>
  );
}

/**
 * `opening` replaces the hero with a variant's featured block. With
 * `promise="lower"` the brand promise moves below Find where to start as a
 * quieter section (its heading becomes an H2, the opening supplies the H1).
 * `beforeServices` sits between the opening and Find where to start; when a
 * variant supplies it, the quiet Coming soon list inside Find where to start
 * is left out (the variant shows those topics itself). `promise="none"`
 * (Variant B, Relay 30) drops the brand promise block entirely.
 */
export function HomeContent({ opening, beforeServices, promise = 'top' }: {
  opening?: (hero: ReactNode) => ReactNode;
  beforeServices?: ReactNode;
  promise?: 'top' | 'lower' | 'none';
}) {
  const hero = <HomeHero />;
  return (
    <>
      <SiteHeader />
      <main id="main" tabIndex={-1} className="home-main">
        {opening ? opening(hero) : (
          <section className="hero" aria-labelledby="hero-title">{hero}</section>
        )}
        {beforeServices}

        <section id={WAYS_TO_START_ID} className="services" aria-labelledby="services-title" tabIndex={-1}>
          <div className="services-head">
            <h2 id="services-title">Find where to start</h2>
          </div>
          <ul className="panel-grid discovery-grid">
            {PANELS.map((p) => (
              <li key={p.href} className="panel-reveal" data-enter="">
                <Link href={p.href} className="panel" aria-labelledby={`service-title-${p.art}`} aria-describedby={'description' in p ? `service-description-${p.art}` : undefined} style={{ ['--panel-accent' as string]: p.accent }}>
                  <PanelArt kind={p.art} />
                  <span className="panel-text">
                    <span id={`service-title-${p.art}`} className="panel-title">{p.title}</span>
                    {'description' in p ? <span id={`service-description-${p.art}`} className="panel-description">{p.description}</span> : null}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <KitFinderCard />
          {beforeServices ? null : <ComingSoon id="home-coming-soon" className="home-coming-soon" />}
        </section>
        {promise === 'lower' ? (
          <section className="home-promise" aria-labelledby="promise-title">
            <HomeHero level={2} />
          </section>
        ) : null}
        <StorefrontReveal />
      </main>

      <div className="lower">
        <HomeTrust />
        <nav className="lower-section journey-actions" aria-label="Learn about Rhythm Biome">
          <Link href="/how-it-works" className="btn btn-secondary">How it works</Link>
          <Link href="/science" className="btn btn-secondary">Science</Link>
          <Link href="/help" className="btn btn-secondary">FAQs &amp; Support</Link>
        </nav>
        <SiteFooter />
      </div>
    </>
  );
}
