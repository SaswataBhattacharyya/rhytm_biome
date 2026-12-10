/**
 * Journey card art (Relay 30): the Our Solutions cards reuse the sharp Home
 * photographs, with a 720 px source for card widths and the 1536 px source
 * for high-density screens. Scalp uses the Home Coming soon collage. A slug
 * without a mapped photo falls back to its original cover.
 */
const ART: Record<string, { src: string; smallSrc?: string; width: number; height: number; position?: string }> = {
  'intimate-health': { src: '/journeys/featured/couples-hero.webp', smallSrc: '/journeys/featured/couples-hero-720.webp', width: 1536, height: 1024 },
  'vaginal-wellness': { src: '/journeys/featured/vaginal-wellness-hero.webp', smallSrc: '/journeys/featured/vaginal-wellness-hero-720.webp', width: 1536, height: 1024 },
  'high-protein-gut': { src: '/journeys/featured/high-protein-gut-hero.webp', smallSrc: '/journeys/featured/high-protein-gut-hero-720.webp', width: 1536, height: 1024 },
  'acne-prone-skin': { src: '/journeys/featured/acne-prone-skin-hero.webp', smallSrc: '/journeys/featured/acne-prone-skin-hero-720.webp', width: 1536, height: 1024 },
  'glp-1-gut': { src: '/journeys/covers/glp-1-gut.webp', width: 720, height: 405 },
  'scalp-health': { src: '/journeys/featured/scalp-collage.webp', width: 960, height: 640 },
  'gut-wellness': { src: '/journeys/featured/gut-wellness-hero.webp', smallSrc: '/journeys/featured/gut-wellness-hero-720.webp', width: 1536, height: 1024, position: '50% 35%' },
  'skin-wellness': { src: '/journeys/featured/skin-wellness-hero.webp', smallSrc: '/journeys/featured/skin-wellness-hero-720.webp', width: 1536, height: 1024, position: '55% 35%' },
};

/** The card photo for a journey (smaller source when there is one), e.g. for the kit finder result. */
export const journeyPhoto = (slug: string) => { const a = ART[slug]; return a ? a.smallSrc ?? a.src : `/journeys/covers/${slug}.webp`; };

export function JourneyImage({ slug }: { slug: string }) {
  const art = ART[slug] ?? { src: `/journeys/covers/${slug}.webp`, width: 720, height: 405 };
  return (
    <span className="journey-image">
      {/* eslint-disable-next-line @next/next/no-img-element -- supplied WebP with its own responsive sources */}
      <img src={art.src} width={art.width} height={art.height} alt="" loading="lazy" decoding="async"
        srcSet={art.smallSrc ? `${art.smallSrc} 720w, ${art.src} ${art.width}w` : undefined}
        sizes={art.smallSrc ? '(min-width: 1100px) 360px, (min-width: 700px) 50vw, 100vw' : undefined}
        style={art.position ? { objectPosition: art.position } : undefined} />
    </span>
  );
}

export function JourneyIcon({ slug }: { slug: string }) {
  const icon = `url("/journeys/${slug}.webp")`;

  return (
    <span className="journey-icon" aria-hidden="true" style={{ maskImage: icon, WebkitMaskImage: icon }} />
  );
}
