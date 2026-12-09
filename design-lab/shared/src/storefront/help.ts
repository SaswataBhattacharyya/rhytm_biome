/**
 * Relay 31 · Help & information copy shared by the website (/help, /science,
 * /about) and the app's Help & information screens. Synthetic pilot wording;
 * approved policy and clinical copy replaces it before release.
 */
export interface FaqTopic { id: string; title: string; questions: readonly { id: string; question: string; answer: string }[] }

export const FAQ_TOPICS: readonly FaqTopic[] = [
  {
    id: 'tests-and-kits',
    title: 'Tests and kits',
    questions: [
      { id: 'testing', question: 'How does testing work?', answer: 'Choose a test, then follow the collection and return instructions included with the kit.' },
      { id: 'find-a-kit', question: 'Where can I see the available kits?', answer: 'Open Marketplace and choose Kits. The kit page has collection details and the current price.' },
      { id: 'register-kit', question: 'How do I register my kit?', answer: 'Sign in, open Account → Kits & samples and enter the code printed inside the box. The video guide shows each step.' },
    ],
  },
  {
    id: 'orders-and-account',
    title: 'Orders and account',
    questions: [
      { id: 'orders', question: 'Where can I see my orders?', answer: 'Sign in and open Orders & deliveries in your account to see your order history and status.' },
      { id: 'report-location', question: 'Where can I find my report?', answer: 'A reviewed report appears under Reports once it has been released.' },
      { id: 'daily-log', question: 'Is the daily log the same as a lab result?', answer: 'The daily log records how you feel. Your lab results appear separately under Reports.' },
    ],
  },
];

export const SCIENCE_COPY = {
  lede: 'Our approach asks which microbes are present in a sample and what their activity can tell us.',
  sections: [
    { title: 'Metagenomics', body: 'Metagenomics reads DNA from many organisms in the same sample. The lab can use those sequences to identify microbes. The sample site matters because different parts of the body are home to different communities.' },
    { title: 'Metabolomics', body: 'Metabolomics looks at small molecules called metabolites. Where a test includes this measurement, it can give clues about what microbes are producing or changing in the sample.' },
    { title: 'From sample to report', body: 'A reviewed report explains what the test found and discusses possible next steps. If you repeat the same test, you can compare it with earlier results to see what has changed.' },
  ],
} as const;

export const ABOUT_COPY = {
  lede: 'We’re building at-home microbiome testing for Indian families, with reviewed reports and a way to follow changes over time.',
  vision: 'A lifelong microbiome relationship for every Indian family.',
  mission: 'Make it easier to collect a sample at home, understand the results and decide what to do next. For people who choose to follow up, check-ins and repeat tests help bring those results together over time.',
} as const;

/** The How it works cycle (web /how-it-works ProcessCycle), in short form for the app. */
export const HOW_IT_WORKS_STEPS = [
  { title: 'Test', detail: 'Choose your kit, collect the sample at home and return it using the kit instructions.' },
  { title: 'Decide', detail: 'Open your reviewed report to see what was found and the suggested next step.' },
  { title: 'Restore', detail: 'If your report includes a Restore option, review what it includes, how to use it and the price before deciding.' },
  { title: 'Engage', detail: 'If you choose to check in, record how you feel and what has changed.' },
  { title: 'Retest', detail: 'If your programme includes a follow-up test, use its schedule to see when you’re due.' },
] as const;

/**
 * The one company WhatsApp Business number for “Chat on WhatsApp”, configured
 * at build time (web NEXT_PUBLIC_RB_WHATSAPP_NUMBER, app
 * EXPO_PUBLIC_RB_WHATSAPP_NUMBER), digits with country code. Unset or
 * malformed → null, and only FAQs & Support is offered. No prefilled text, so
 * no account or report detail leaves the app.
 */
export function supportWhatsAppUrl(raw: string | undefined): string | null {
  const digits = (raw ?? '').replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15 ? `https://wa.me/${digits}` : null;
}
