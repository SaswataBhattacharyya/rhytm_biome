/** The landing page retains the magnifying-glass scene and its scroll reveal. */
import Link from 'next/link';
import { COMPOSITE_OFF_AT, TRANSITION_VIEWPORTS } from '../microscope/layout';
import { KnowledgeProvider } from './KnowledgeProvider';
import { DriftLane } from './LowerAmbient';
import { MicroscopeStage } from './MicroscopeStage';
import { PanelArt } from './PanelArt';
import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';
import { StorefrontReveal } from './StorefrontReveal';
import { HomeTrust } from './trust/HomeTrust';

const PANELS = [
  { href: '/journeys#personas', art: 'persona', title: 'Choose your persona', description: 'Find a journey that fits your health concerns and lifestyle.', accent: 'var(--accent-vaginal)' },
  { href: '/journeys#wellness', art: 'wellness', title: 'Wellness programs', description: 'Explore gut, vaginal and skin testing with options for follow-up.', accent: 'var(--accent-skin)' },
  { href: '/marketplace', art: 'products', title: 'Marketplace', accent: 'var(--accent-gut)' },
] as const;

/**
 * REVEAL-01: in the live scene, services start entering only after the glass
 * has been fully removed (composite off at p = COMPOSITE_OFF_AT). The runway is
 * ordinary page flow (no pinning) and collapses to zero for reduced motion,
 * no-WebGL and no-JS, so service links are immediately reachable there.
 * Large-viewport units keep the guarantee when mobile browser bars collapse.
 */
const RUNWAY = `calc(${((1 + COMPOSITE_OFF_AT * TRANSITION_VIEWPORTS + 0.03) * 100).toFixed(1)}lvh - 100svh)`;

export function HomeContent() {
  return (
    <KnowledgeProvider>
      <SiteHeader />
      <div id="scene-zone" className="scene-zone">
        <MicroscopeStage />
        <main id="main" tabIndex={-1}>
          <section className="hero" aria-labelledby="hero-title">
            <div className="hero-copy">
              <h1 id="hero-title" data-enter="intro">A lifelong microbiome relationship for every Indian family</h1>
              <p className="lede" data-enter="intro">
                Get to know your microbiome and follow its rhythm over time.
              </p>
              <div className="hero-actions">
                <Link href="/journeys" className="btn btn-primary btn-large">
                  Our Journeys
                </Link>
                <Link href="/how-it-works" className="btn btn-secondary btn-large">
                  How it works
                </Link>
              </div>
            </div>
            <div className="lens-anchor" data-lens-anchor aria-hidden="true" />
          </section>

          <div className="realm-runway" aria-hidden="true" style={{ ['--realm-runway' as string]: RUNWAY }} />

          <section className="services" aria-labelledby="services-title">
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
          </section>
          <StorefrontReveal />
        </main>
      </div>

      <div className="lower">
        <DriftLane index={0} />
        <HomeTrust />
        <DriftLane index={1} />
        <nav className="lower-section journey-actions" aria-label="Learn about Rhythm Biome">
          <Link href="/how-it-works" className="btn btn-secondary">How it works</Link>
          <Link href="/science" className="btn btn-secondary">Science</Link>
          <Link href="/help" className="btn btn-secondary">FAQs &amp; Support</Link>
        </nav>
        <DriftLane index={2} />
        <DriftLane index={3} />
        <SiteFooter />
      </div>
    </KnowledgeProvider>
  );
}
