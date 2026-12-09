/**
 * Featured Home scenes (Relay 28 working captions and routes, in order). One
 * real link per scene: the photo and caption share its destination, and the
 * accessible name adds the solution (`solution`) after the visible headline.
 * Lines reuse the approved wording and make no diagnosis, treatment or
 * outcome claims.
 *
 * Photos live under `/journeys/`. The first four are the supplied catalogue
 * covers (small originals, 211–720 px wide); the fifth is the supplied
 * mixed-source acne collage. Frames keep each photo's own proportions
 * (`width`/`height`), so nothing is cropped or distorted and both collages
 * keep all four tiles. `alt` describes the photo for when it is announced on
 * its own; inside the scene link it is decorative because the link already
 * carries the headline and solution.
 */
export interface FeaturedScene {
  slug: string;
  caption: string;
  line: string;
  /** Solution name appended to the link's accessible name. */
  solution: string;
  href: string;
  /** Journey whose accent tints the frame and fallback. */
  journey: string;
  image: { src: string; smallSrc?: string; width: number; height: number; position: string; alt: string };
}

export const FEATURED_SCENES: readonly FeaturedScene[] = [
  {
    slug: 'couples',
    caption: 'Let’s talk about intimate health. Together.',
    line: 'At-home intimate health testing for both partners.',
    solution: 'Intimate Health for Couples',
    href: '/journeys/intimate-health?option=couples',
    journey: 'intimate-health',
    image: { src: '/journeys/featured/couples-hero.webp', smallSrc: '/journeys/featured/couples-hero-720.webp', width: 1536, height: 1024, position: '50% 50%', alt: 'A smiling couple sharing a meal at home.' },
  },
  {
    slug: 'vaginal-wellness',
    caption: 'When something feels different.',
    line: 'Get to know your vaginal microbiome.',
    solution: 'Vaginal Wellness',
    href: '/journeys/vaginal-wellness',
    journey: 'vaginal-wellness',
    image: { src: '/journeys/featured/vaginal-wellness-hero.webp', smallSrc: '/journeys/featured/vaginal-wellness-hero-720.webp', width: 1536, height: 1024, position: '50% 50%', alt: 'A woman meditating cross-legged in a bright room.' },
  },
  {
    slug: 'glp-1-gut',
    caption: 'On GLP-1? Check in with your gut.',
    line: 'Explore gut microbiome testing while taking GLP-1 medication.',
    solution: 'Gut Health on GLP-1',
    href: '/journeys/glp-1-gut',
    journey: 'glp-1-gut',
    image: { src: '/journeys/covers/glp-1-gut.webp', width: 720, height: 405, position: '50% 50%', alt: 'A person stepping onto a bathroom scale.' },
  },
  {
    slug: 'high-protein-gut',
    caption: 'More protein. How’s your gut feeling?',
    line: 'Explore gut testing for a high-protein diet.',
    solution: 'High-Protein Gut Health',
    href: '/journeys/high-protein-gut',
    journey: 'high-protein-gut',
    image: { src: '/journeys/featured/high-protein-gut-hero.webp', smallSrc: '/journeys/featured/high-protein-gut-hero-720.webp', width: 1536, height: 1024, position: '50% 50%', alt: 'A man lifting a dumbbell in a gym.' },
  },
  {
    slug: 'acne-prone-skin',
    caption: 'Breakouts on your mind?',
    line: 'Get to know your skin microbiome.',
    solution: 'Acne-Prone Skin',
    href: '/journeys/acne-prone-skin',
    journey: 'acne-prone-skin',
    image: { src: '/journeys/featured/acne-prone-skin-hero.webp', smallSrc: '/journeys/featured/acne-prone-skin-hero-720.webp', width: 1536, height: 1024, position: '50% 50%', alt: 'Four close-ups of skin: small bumps, inflamed spots, dry flaking texture and darker marks left after breakouts.' },
  },
  {
    slug: 'gut-wellness',
    caption: 'Get to know your gut, one check-in at a time',
    line: 'Gut testing and follow-up care.',
    solution: 'Gut Wellness',
    href: '/journeys/gut-wellness',
    journey: 'gut-wellness',
    image: { src: '/journeys/featured/gut-wellness-hero.webp', smallSrc: '/journeys/featured/gut-wellness-hero-720.webp', width: 1536, height: 1024, position: '50% 40%', alt: 'A man at the table with his hand on his abdomen during a meal.' },
  },
  {
    slug: 'skin-wellness',
    caption: 'Get to know your skin beyond the mirror',
    line: 'Skin testing and follow-up care.',
    solution: 'Skin Wellness',
    href: '/journeys/skin-wellness',
    journey: 'skin-wellness',
    image: { src: '/journeys/featured/skin-wellness-hero.webp', smallSrc: '/journeys/featured/skin-wellness-hero-720.webp', width: 1536, height: 1024, position: '55% 40%', alt: 'A woman looking closely at her cheek in a round mirror.' },
  },
];

/** Coming soon cards shown straight after the featured scenes on Home. */
export const COMING_SOON_CARDS = [
  {
    key: 'scalp',
    title: 'Scalp Health',
    caption: 'When the flakes keep coming back.',
    href: '/journeys/scalp-health',
    image: {
      src: '/journeys/featured/scalp-collage.webp', width: 960, height: 640, position: '50% 50%',
      alt: 'Four close-ups of scalps: a thinning crown, scaling along a hairline, flakes along a parting and scaling across a crown.',
    },
  },
  {
    key: 'babies',
    title: 'Baby Health',
    caption: 'Small beginnings. A growing microbiome.',
    href: '/journeys/babies',
    image: {
      src: '/journeys/featured/baby-report.webp', width: 536, height: 1536, position: '30% 34%',
      alt: 'Illustration of a baby curled up before birth, from the Rhythm Biome baby report cover.',
    },
  },
  {
    key: 'pets',
    title: 'Pet Health',
    caption: 'Curious about your pet’s microbiome?',
    href: '/journeys/pets',
    image: {
      src: '/journeys/featured/pets-report.webp', width: 544, height: 1536, position: '50% 20%',
      alt: 'A golden retriever with a sleeping tabby kitten, from the Rhythm Biome pet report cover.',
    },
  },
] as const;
