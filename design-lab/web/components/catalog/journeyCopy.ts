/**
 * Relay 24 draft Journey copy (deck-based, from relay/24_CLAUDE_TASK.md).
 *
 * Presentation only, pending Codex copy review. Sellable ids, titles, prices,
 * specimens and availability still come from the published catalogue; these
 * lines only describe the journey and what each purchase option leads to.
 * No prices, claims, evidence targets or formulation details belong here.
 */

export type JourneyCopy = {
  /** "About this journey" paragraph. */
  about: string;
  /** Short "Getting started" steps, in order. */
  start: readonly string[];
};

export const JOURNEY_COPY: Record<string, JourneyCopy> = {
  'intimate-health': {
    about: 'Individual testing uses one vaginal swab. With Couples testing, each partner collects a separate sample. A reviewed report helps you decide what to do next.',
    start: [
      'Choose Individual or Couples.',
      'Each partner follows the instructions for their own sample.',
      'External Intimate Care is the same in both options and is for the vaginal participant.',
    ],
  },
  'glp-1-gut': {
    about: 'Get a baseline with a home stool test. Between tests, optional check-ins give you a place to record changes in digestive comfort and bowel habits.',
    start: ['Start with the home stool kit.', 'Read your report when it’s ready and review any suggested next steps.'],
  },
  'high-protein-gut': {
    about: 'Use a home stool test to learn about your gut microbiome. Optional check-ins give you a record of how you feel after meals and how that changes over time.',
    start: ['Use the home stool kit.', 'Read your reviewed report in your account.'],
  },
  'scalp-health': {
    about: 'A home scalp swab gives you a starting point. Use your reviewed report to consider your next step, and log changes in itching or flaking if you want to.',
    start: ['Use the scalp swab kit.', 'Once the report is ready, review any suggested next steps.'],
  },
  'acne-prone-skin': {
    about: 'Start with a home skin swab to learn about the microbes on your skin. If you choose to check in, you can keep a record of changes you notice over time.',
    start: ['Follow the kit’s collection guide.', 'Read your reviewed report and decide what you’d like to do next.'],
  },
  'gut-wellness': {
    about: 'Learn about your gut microbiome through a home stool sample and a reviewed report. If you test again, you can use the reports to follow changes over time.',
    start: ['Start with a home stool kit.', 'Use your reviewed report to understand the findings and decide what to do next.'],
  },
  'vaginal-wellness': {
    about: 'Collect a vaginal swab at home and read your reviewed report in your account. It explains what the test found and whether a next step is suggested.',
    start: ['Start with the vaginal kit.', 'Follow its collection and return instructions.'],
  },
  'skin-wellness': {
    about: 'Start with a home skin swab and a reviewed report. Use optional check-ins to record how your skin feels between tests.',
    start: ['Start with a skin swab.', 'Use your reviewed report to guide the next step.'],
  },
};

/** One or two short lines per purchase option: what you get, then what happens next. */
export const OFFER_COPY = {
  kit: {
    get: (specimen: string | null) => (specimen ? `A home collection kit: ${specimen.toLowerCase()}.` : 'A home collection kit.'),
    next: 'Collection and return instructions come in the kit and are on the kit page.',
    nextCouples: 'Each partner follows the instructions for their own sample, in the kit and on the kit page.',
  },
  product: {
    next: 'See the product page for details and where to find directions.',
  },
  combo: {
    get: 'The kit together with:',
    next: 'Open each item to buy it separately and find its instructions.',
  },
  yearly: {
    get: (kits: number) => `${kits} kits across the year, with products.`,
    next: 'Your calendar shows when each test is due, and you can check in between tests.',
  },
} as const;
