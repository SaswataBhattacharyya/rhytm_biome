/** Draft discovery copy. Sellable IDs, prices and stock belong to the published catalogue. */
export const JOURNEY_BUNDLES = {
  'intimate-care': {
    title: 'Intimate Care Bundle',
    description: 'Personal care products for the vaginal participant in the Couples kit.',
  },
  'glp-1-gut': {
    title: 'GLP-1 Gut Bundle',
    description: 'A product bundle for the GLP-1 gut journey. The home stool kit is available separately.',
  },
  'high-protein-gut': {
    title: 'High-Protein Gut Bundle',
    description: 'A product bundle for the high-protein gut journey, with a separate home stool kit for testing.',
  },
  'scalp-care': {
    title: 'Scalp Care Bundle',
    description: 'A scalp care bundle for the Scalp Health journey. Optional check-ins let you keep track of itching and flaking.',
  },
  'acne-prone-skin': {
    title: 'Acne-Prone Skin Bundle',
    description: 'A skincare bundle for the Acne-Prone Skin journey. You can keep track of how your skin feels through optional check-ins.',
  },
} as const;

type JourneyOption = {
  key: string;
  label?: string;
  kit: string;
  productSlugs: readonly string[];
};

type Journey = {
  slug: string;
  title: string;
  description: string;
  options: readonly [JourneyOption, ...JourneyOption[]];
};

const gutKit = 'Gut Microbiome Kit';
const vaginalKit = 'Vaginal Microbiome Kit';
const skinKit = 'Skin Microbiome Kit';

export const PERSONAS: readonly Journey[] = [
  {
    slug: 'intimate-health',
    title: 'Intimate Health',
    description: 'For couples. One kit with a vaginal swab and a penile swab.',
    // Owner decision (10 Dec 2026): couples only. There is no penile-only kit;
    // one person testing alone is pointed to Vaginal Wellness (INTIMATE_INDIVIDUAL_REDIRECT).
    options: [
      { key: 'couples', label: 'Couples kit', kit: 'Couples Intimate Microbiome Kit', productSlugs: ['rhythm-intimate-gel'] },
    ],
  },
  {
    slug: 'glp-1-gut',
    title: 'Gut Health on GLP-1',
    description: 'For people taking GLP-1 medication.',
    options: [{ key: 'default', kit: gutKit, productSlugs: ['move-sachet'] }],
  },
  {
    slug: 'high-protein-gut',
    title: 'Gut Health on a High-Protein Diet',
    description: 'For high-protein diets and supplements.',
    options: [{ key: 'default', kit: gutKit, productSlugs: ['protein-pair-sachet'] }],
  },
  {
    slug: 'scalp-health',
    title: 'Scalp Health',
    description: 'For a flaky or itchy scalp.',
    options: [{ key: 'default', kit: 'Scalp Microbiome Kit', productSlugs: ['scalp-reset-serum'] }],
  },
  {
    slug: 'acne-prone-skin',
    title: 'Acne-Prone Skin',
    description: 'For acne-prone skin.',
    options: [{ key: 'default', kit: skinKit, productSlugs: ['clear-gel'] }],
  },
];

export const WELLNESS_PROGRAMMES: readonly Journey[] = [
  {
    slug: 'gut-wellness',
    title: 'Gut Wellness',
    description: 'Gut testing and follow-up care.',
    options: [{ key: 'default', kit: gutKit, productSlugs: ['l-plantarum-chicory-fiber'] }],
  },
  {
    slug: 'vaginal-wellness',
    title: 'Vaginal Wellness',
    description: 'Vaginal testing for one person, with or without a partner.',
    options: [{ key: 'default', kit: vaginalKit, productSlugs: ['rhythm-intimate-gel'] }],
  },
  {
    slug: 'skin-wellness',
    title: 'Skin Wellness',
    description: 'Skin testing and follow-up care.',
    options: [{ key: 'default', kit: skinKit, productSlugs: ['skin-care', 'very-dry-skin-cream'] }],
  },
];

export const YEARLY_KIT_COUNT = 3;

/**
 * Old `/journeys/intimate-health?option=individual` links open Vaginal
 * Wellness with this note (`from=intimate-individual`).
 */
export const INTIMATE_INDIVIDUAL_REDIRECT = {
  slug: 'vaginal-wellness',
  from: 'intimate-individual',
  note: 'Testing on your own? Vaginal Wellness uses a single swab.',
} as const;

export function isRetiredIntimateIndividual(slug: unknown, option: unknown) {
  return slug === 'intimate-health' && option === 'individual';
}

export function findJourney(slug: string) {
  const persona = PERSONAS.find((journey) => journey.slug === slug);
  if (persona) return { journey: persona, kind: 'persona' } as const;

  const programme = WELLNESS_PROGRAMMES.find((journey) => journey.slug === slug);
  return programme ? { journey: programme, kind: 'wellness' } as const : null;
}
