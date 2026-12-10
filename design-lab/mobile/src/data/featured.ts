/**
 * Relay 29 · native Home and Explore content, mirroring the approved Variant B
 * website (design-lab/web/lib/featuredScenes.ts). Same five scenes, same
 * order, same captions; each scene opens a native solution screen. Photos are
 * the lighter 720 px WebPs from web/public/journeys (provenance in the web
 * ASSETS notes); report art for Baby and Pets is the approved Coming soon art.
 * Synthetic presentation only: no health data, no claims.
 */
import type { ImageSourcePropType } from 'react-native';

export interface NativeScene {
  slug: string;
  caption: string;
  line: string;
  /** Solution name read after the caption by screen readers. */
  solution: string;
  /** Native journey route params. */
  journey: string;
  option?: string;
  accent: 'gut' | 'skin' | 'vaginal';
  image: ImageSourcePropType;
  ratio: number;
  alt: string;
}

export const FEATURED: readonly NativeScene[] = [
  {
    slug: 'couples',
    caption: 'Let’s talk about intimate health. Together.',
    line: 'At-home intimate health testing for both partners.',
    solution: 'Intimate Health for Couples',
    journey: 'intimate-health',
    option: 'couples',
    accent: 'vaginal',
    image: require('../../assets/journeys/couples-hero-720.webp'),
    ratio: 3 / 2,
    alt: 'A smiling couple sharing a meal at home.',
  },
  {
    slug: 'vaginal-wellness',
    caption: 'When something feels different.',
    line: 'Get to know your vaginal microbiome.',
    solution: 'Vaginal Wellness',
    journey: 'vaginal-wellness',
    accent: 'vaginal',
    image: require('../../assets/journeys/vaginal-wellness-hero-720.webp'),
    ratio: 3 / 2,
    alt: 'A woman meditating cross-legged in a bright room.',
  },
  {
    slug: 'glp-1-gut',
    caption: 'On GLP-1? Check in with your gut.',
    line: 'Gut testing for people taking GLP-1 medication.',
    solution: 'Gut Health on GLP-1',
    journey: 'glp-1-gut',
    accent: 'gut',
    image: require('../../assets/journeys/glp-1-gut.webp'),
    ratio: 16 / 9,
    alt: 'A person stepping onto a bathroom scale.',
  },
  {
    slug: 'high-protein-gut',
    caption: 'More protein. How’s your gut feeling?',
    line: 'Gut testing for high-protein routines.',
    solution: 'High-Protein Gut Health',
    journey: 'high-protein-gut',
    accent: 'gut',
    image: require('../../assets/journeys/high-protein-gut-hero-720.webp'),
    ratio: 3 / 2,
    alt: 'A man lifting a dumbbell in a gym.',
  },
  {
    slug: 'acne-prone-skin',
    caption: 'Breakouts on your mind?',
    line: 'Get to know your skin microbiome.',
    solution: 'Acne-Prone Skin',
    journey: 'acne-prone-skin',
    accent: 'skin',
    image: require('../../assets/journeys/acne-prone-skin-hero-720.webp'),
    ratio: 3 / 2,
    alt: 'Four close-ups of skin: small bumps, inflamed spots, dry flaking texture and darker marks.',
  },
  {
    slug: 'gut-wellness',
    caption: 'Get to know your gut, one check-in at a time',
    line: 'Gut testing and follow-up care.',
    solution: 'Gut Wellness',
    journey: 'gut-wellness',
    accent: 'gut',
    image: require('../../assets/journeys/gut-wellness-hero-720.webp'),
    ratio: 3 / 2,
    alt: 'A man at the table with his hand on his abdomen during a meal.',
  },
  {
    slug: 'skin-wellness',
    caption: 'Get to know your skin beyond the mirror',
    line: 'Skin testing and follow-up care.',
    solution: 'Skin Wellness',
    journey: 'skin-wellness',
    accent: 'skin',
    image: require('../../assets/journeys/skin-wellness-hero-720.webp'),
    ratio: 3 / 2,
    alt: 'A woman looking closely at her cheek in a round mirror.',
  },
];

/**
 * Home story carousel (owner decision, 10 Dec 2026): Intimate, Vaginal,
 * GLP-1, High-Protein (“gym”) and Skin, in that order. Solutions has no carousel.
 */
export const HOME_STORIES: readonly NativeScene[] = ['couples', 'vaginal-wellness', 'glp-1-gut', 'high-protein-gut', 'acne-prone-skin']
  .map((slug) => FEATURED.find((sc) => sc.slug === slug)!)
  .filter(Boolean);

/** Card art for every journey in Explore (approved web covers). */
export const JOURNEY_ART: Record<string, { image: ImageSourcePropType; ratio: number; position?: 'top' }> = {
  'intimate-health': { image: require('../../assets/journeys/couples-hero-720.webp'), ratio: 3 / 2 },
  'glp-1-gut': { image: require('../../assets/journeys/glp-1-gut.webp'), ratio: 16 / 9 },
  'high-protein-gut': { image: require('../../assets/journeys/high-protein-gut-hero-720.webp'), ratio: 3 / 2 },
  'scalp-health': { image: require('../../assets/journeys/scalp-collage.webp'), ratio: 3 / 2 },
  'acne-prone-skin': { image: require('../../assets/journeys/acne-prone-skin-hero-720.webp'), ratio: 3 / 2 },
  'gut-wellness': { image: require('../../assets/journeys/gut-wellness-hero-720.webp'), ratio: 3 / 2 },
  'vaginal-wellness': { image: require('../../assets/journeys/vaginal-wellness-hero-720.webp'), ratio: 3 / 2 },
  'skin-wellness': { image: require('../../assets/journeys/skin-wellness-hero-720.webp'), ratio: 3 / 2 },
};

/** Scalp keeps its full journey with a Coming soon preview label. */
export const COMING_SOON_JOURNEYS = new Set(['scalp-health']);

export type ComingSoonKind = 'babies' | 'pets';

export const COMING_SOON: readonly {
  key: 'scalp' | ComingSoonKind;
  title: string;
  caption: string;
  image: ImageSourcePropType;
  /** Report art is tall; show its upper portion. */
  report: boolean;
  alt: string;
}[] = [
  { key: 'scalp', title: 'Scalp Health', caption: 'When the flakes keep coming back.', image: require('../../assets/journeys/scalp-collage.webp'), report: false,
    alt: 'Four close-ups of scalps: a thinning crown, scaling along a hairline, flakes along a parting and scaling across a crown.' },
  { key: 'babies', title: 'Baby Health', caption: 'Small beginnings. A growing microbiome.', image: require('../../assets/journeys/baby-report.webp'), report: true,
    alt: 'Illustration of a baby curled up before birth, from the Rhythm Biome baby report cover.' },
  { key: 'pets', title: 'Pet Health', caption: 'Curious about your pet’s microbiome?', image: require('../../assets/journeys/pets-report.webp'), report: true,
    alt: 'A golden retriever with a sleeping tabby kitten, from the Rhythm Biome pet report cover.' },
];
