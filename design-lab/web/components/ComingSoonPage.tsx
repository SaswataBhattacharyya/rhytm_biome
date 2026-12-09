import Link from 'next/link';
import { COMING_SOON_CARDS } from '../lib/featuredScenes';
import { BackLink } from './BackLink';
import { CatalogShell } from './catalog/CatalogShell';
import type { ComingSoonKey } from './ComingSoon';
import { Logo } from './Logo';

/**
 * Branded holding page for a topic that is not on sale yet (Baby Health, Pet
 * Health; Relay 28 §3): the report cover artwork, the Rhythm Biome logo, a
 * Coming soon label and a visible return to the Coming soon list. No
 * catalogue entry, sign-in return or purchase path.
 */
export function ComingSoonPage({ kind, title }: { kind: Exclude<ComingSoonKey, 'scalp'>; title: string }) {
  const card = COMING_SOON_CARDS.find((c) => c.key === kind)!;
  return (
    <CatalogShell>
      <BackLink href="/journeys#coming-soon">Coming soon</BackLink>
      <div className="soon-page soon-page-art">
        <div className="soon-page-copy">
          <Logo height={34} />
          <span className="soon-badge">Coming soon</span>
          <h1>{title}</h1>
          <p className="lede">{card.caption}</p>
          <Link href="/journeys#coming-soon" className="btn btn-secondary">Back to Coming soon</Link>
        </div>
        <figure className="soon-page-figure">
          {/* eslint-disable-next-line @next/next/no-img-element -- supplied report artwork */}
          <img src={card.image.src} width={card.image.width} height={card.image.height} alt={card.image.alt}
            fetchPriority="high" style={{ objectPosition: card.image.position }} />
        </figure>
      </div>
    </CatalogShell>
  );
}
