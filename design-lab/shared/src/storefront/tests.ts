/**
 * Six-test storefront preview (Relay 12, plans 35 and 36).
 *
 * The typed catalogue (`TestType`, generated from OpenAPI) supports all six
 * report families and carries kit availability. This module keeps the
 * missing PRESENTATION metadata in a separate, clearly synthetic fixture and
 * merges it with whatever the active CatalogSource returns:
 *
 *   - A family with a test in the active catalogue (fixture or connected)
 *     uses that test's id, title, price and media. Only these can be bought,
 *     and only through the existing cart with that catalogue id.
 *   - A family without one is shown as a PREVIEW-ONLY entry when the
 *     preview is on (default for the fixture catalogue; opt-in for the
 *     connected catalogue). Preview-only entries never reach any cart.
 *   - Catalogue tests that don't match a family (or a second test in the
 *     same family) are kept after the six, without preview metadata.
 *
 * All copy below is a working label pending owner and scientific review:
 * no outcomes, statistics, prices or turnaround promises. Accent colours
 * come from the approved report palette (assets/report-color-tokens.json,
 * `background` values) and are used sparingly.
 */
import { COUPLES_KIT_ID, SCALP_KIT_ID } from '../catalog/journey-fixture';
import type { Media, TestType } from '../catalog/types';

export const REPORT_FAMILIES = ['gut', 'skin', 'vaginal', 'infant', 'pet', 'protein'] as const;
export type ReportFamily = (typeof REPORT_FAMILIES)[number];
export const isReportFamily = (v: unknown): v is ReportFamily => typeof v === 'string' && (REPORT_FAMILIES as readonly string[]).includes(v);

export const FAMILY_LABEL: Record<ReportFamily, string> = {
  gut: 'Gut',
  skin: 'Skin',
  vaginal: 'Vaginal',
  infant: 'Infant',
  pet: 'Pet',
  protein: 'Protein',
};

/** Approved report palette (assets/report-color-tokens.json → palettes.*.background). */
export const FAMILY_ACCENT: Record<ReportFamily, string> = {
  gut: '#FAD15C',
  skin: '#9FB38F',
  vaginal: '#B39ACD',
  infant: '#D5A18E',
  pet: '#87B9D4',
  protein: '#E7A66C',
};

/** Original line icons drawn per platform; every icon is shown with its text label. */
export const FEATURE_KINDS = ['specimen', 'home', 'kit', 'report', 'choice'] as const;
export type FeatureKind = (typeof FEATURE_KINDS)[number];
export interface TestFeature {
  kind: FeatureKind;
  label: string;
}

export interface KitOption {
  id: string;
  label: string;
  summary: string;
  contents: string[];
}

export interface HowStep {
  title: string;
  body: string;
}

export type SampleReportSlot = { kind: 'synthetic'; title: string } | { kind: 'unavailable' };

export interface TestPresentation {
  family: ReportFamily;
  /** Route id used when the family has no catalogue test (preview-only). */
  previewId: string;
  title: string;
  /** One short sentence for cards. */
  summary: string;
  whoFor: string;
  specimen: string;
  features: TestFeature[];
  howItWorks: HowStep[];
  turnaround: string;
  /** One option → single kit summary; several → kit choice on the detail page. */
  kits: KitOption[];
  sample: SampleReportSlot;
}

const steps = (collect: string): HowStep[] => [
  { title: 'Order your kit', body: 'Choose the kit on this page and complete checkout.' },
  { title: 'Collect at home', body: collect },
  { title: 'Send it back', body: 'Seal the sample and return it with the packaging in your kit.' },
  { title: 'Read your report', body: 'Your report appears in your account after review.' },
];

const PENDING_TURNAROUND = 'To be confirmed before launch.';

/** Working labels and synthetic presentation metadata. Not catalogue data. */
export const TEST_PRESENTATION: Record<ReportFamily, TestPresentation> = {
  gut: {
    family: 'gut',
    previewId: 'preview-gut',
    title: 'Gut microbiome test',
    summary: 'A home stool sample for a look at your gut microbiome.',
    whoFor: 'Adults curious about their gut microbiome.',
    specimen: 'Stool',
    features: [
      { kind: 'specimen', label: 'Stool sample' },
      { kind: 'home', label: 'Collect at home' },
      { kind: 'kit', label: 'Kit with return pack' },
      { kind: 'report', label: 'Report in your account' },
    ],
    howItWorks: steps('Follow the illustrated instructions to collect a small stool sample.'),
    turnaround: PENDING_TURNAROUND,
    kits: [{ id: 'gut-kit', label: 'Gut kit', summary: 'Everything for one stool sample.', contents: ['Collection tube', 'Illustrated instructions', 'Return pack'] }],
    sample: { kind: 'synthetic', title: 'Gut sample report' },
  },
  skin: {
    family: 'skin',
    previewId: 'preview-skin',
    title: 'Skin microbiome test',
    summary: 'A gentle skin swab, collected at home.',
    whoFor: 'Adults who want to learn about their skin microbiome.',
    specimen: 'Skin swab',
    features: [
      { kind: 'specimen', label: 'Skin swab' },
      { kind: 'home', label: 'Collect at home' },
      { kind: 'kit', label: 'Kit with return pack' },
      { kind: 'report', label: 'Report in your account' },
    ],
    howItWorks: steps('Swab the area described in your instructions.'),
    turnaround: PENDING_TURNAROUND,
    kits: [{ id: 'skin-kit', label: 'Skin kit', summary: 'Everything for one skin swab.', contents: ['Swab and tube', 'Illustrated instructions', 'Return pack'] }],
    sample: { kind: 'unavailable' },
  },
  vaginal: {
    family: 'vaginal',
    previewId: 'preview-vaginal',
    title: 'Vaginal microbiome test',
    summary: 'A private swab for the vaginal microbiome, collected at home.',
    whoFor: 'Adults with a vagina. Eligibility details follow clinical review.',
    specimen: 'Vaginal swab',
    features: [
      { kind: 'specimen', label: 'Vaginal swab' },
      { kind: 'home', label: 'Collect at home' },
      { kind: 'kit', label: 'Discreet kit' },
      { kind: 'report', label: 'Report in your account' },
    ],
    howItWorks: steps('Take the swab privately, following your instructions.'),
    turnaround: PENDING_TURNAROUND,
    kits: [{ id: 'vaginal-kit', label: 'Vaginal kit', summary: 'Everything for one swab, in discreet packaging.', contents: ['Swab and tube', 'Illustrated instructions', 'Return pack'] }],
    sample: { kind: 'unavailable' },
  },
  infant: {
    family: 'infant',
    previewId: 'preview-infant',
    title: 'Infant gut microbiome test',
    summary: 'A diaper sample for a baby’s gut microbiome, collected by a parent.',
    whoFor: 'Parents or guardians collecting for a baby. Age range to be confirmed.',
    specimen: 'Infant stool (diaper sample)',
    features: [
      { kind: 'specimen', label: 'Diaper sample' },
      { kind: 'home', label: 'Collect at home' },
      { kind: 'kit', label: 'Kit with return pack' },
      { kind: 'report', label: 'Report in your account' },
    ],
    howItWorks: steps('Collect a small sample from a used diaper, following your instructions.'),
    turnaround: PENDING_TURNAROUND,
    kits: [{ id: 'infant-kit', label: 'Infant kit', summary: 'Everything for one diaper sample.', contents: ['Collection tube and scoop', 'Illustrated instructions', 'Return pack'] }],
    sample: { kind: 'unavailable' },
  },
  pet: {
    family: 'pet',
    previewId: 'preview-pet',
    title: 'Pet gut microbiome test',
    summary: 'A stool sample from your dog or cat, collected at home.',
    whoFor: 'Dog and cat owners. Other animals aren’t covered.',
    specimen: 'Pet stool',
    features: [
      { kind: 'specimen', label: 'Pet stool sample' },
      { kind: 'choice', label: 'Dog or cat kit' },
      { kind: 'home', label: 'Collect at home' },
      { kind: 'report', label: 'Report in your account' },
    ],
    howItWorks: steps('Collect a small, fresh sample from your pet, following your instructions.'),
    turnaround: PENDING_TURNAROUND,
    kits: [
      { id: 'pet-dog', label: 'Dog kit', summary: 'For one dog.', contents: ['Collection tube and scoop', 'Dog instructions', 'Return pack'] },
      { id: 'pet-cat', label: 'Cat kit', summary: 'For one cat.', contents: ['Collection tube and scoop', 'Cat instructions', 'Return pack'] },
    ],
    sample: { kind: 'unavailable' },
  },
  protein: {
    family: 'protein',
    previewId: 'preview-protein',
    title: 'Protein test',
    summary: 'Working title. What this test measures is still being confirmed.',
    whoFor: 'To be confirmed with the owner and lab.',
    specimen: 'To be confirmed',
    features: [
      { kind: 'specimen', label: 'Sample type to be confirmed' },
      { kind: 'kit', label: 'Kit details pending' },
      { kind: 'report', label: 'Report in your account' },
    ],
    howItWorks: steps('Collection steps will be added once the test is confirmed.'),
    turnaround: PENDING_TURNAROUND,
    kits: [{ id: 'protein-kit', label: 'Protein kit', summary: 'Kit contents to be confirmed.', contents: ['Contents to be confirmed'] }],
    sample: { kind: 'unavailable' },
  },
};

export const PREVIEW_TEST_IDS: readonly string[] = REPORT_FAMILIES.map((f) => TEST_PRESENTATION[f].previewId);
export const isPreviewTestId = (id: string) => PREVIEW_TEST_IDS.includes(id);

export interface StorefrontTest {
  /** Route id: the catalogue test id, or the preview id for a preview-only entry. */
  id: string;
  family: ReportFamily | null;
  presentation: TestPresentation | null;
  /** The catalogue test (fixture or connected). null for preview-only entries. */
  test: TestType | null;
  /** Not in the active catalogue: shown for review, never purchasable. */
  previewOnly: boolean;
  title: string;
  summary: string;
  specimen: string;
  price_paise: number | null;
  media: Media[];
}

/** Purchase is offered only for a test in the active catalogue. */
export const isPurchasable = (e: StorefrontTest) => !e.previewOnly && !!e.test && e.test.kit_available !== false;

function fromTest(t: TestType, p: TestPresentation | null): StorefrontTest {
  return {
    id: t.id,
    family: p?.family ?? null,
    presentation: p,
    test: t,
    previewOnly: false,
    title: t.title,
    summary: p?.summary ?? t.description,
    specimen: t.specimen_type,
    price_paise: t.price_paise,
    media: t.media ?? [],
  };
}

function previewOnly(p: TestPresentation): StorefrontTest {
  return {
    id: p.previewId,
    family: p.family,
    presentation: p,
    test: null,
    previewOnly: true,
    title: p.title,
    summary: p.summary,
    specimen: p.specimen,
    price_paise: null,
    media: [],
  };
}

/**
 * Six families in report order, then any other catalogue tests. With
 * `preview: false` only catalogue tests are returned (connected default).
 */
export function buildStorefrontTests(catalogue: readonly TestType[], opts: { preview: boolean }): StorefrontTest[] {
  const used = new Set<string>();
  const out: StorefrontTest[] = [];
  for (const family of REPORT_FAMILIES) {
    const p = TEST_PRESENTATION[family];
    const t = catalogue.find((x) => x.domain === family && !used.has(x.id));
    if (t) {
      used.add(t.id);
      out.push(fromTest(t, p));
    } else if (opts.preview) {
      out.push(previewOnly(p));
    }
  }
  for (const t of catalogue) if (!used.has(t.id)) out.push(fromTest(t, null));
  return out;
}

/** Detail lookup: a catalogue test by id (with its family metadata), or a preview-only entry by preview id. */
export function findStorefrontTest(catalogueTest: TestType | null, id: string, opts: { preview: boolean }): StorefrontTest | null {
  if (catalogueTest) {
    const separateKit = catalogueTest.id === SCALP_KIT_ID || catalogueTest.id === COUPLES_KIT_ID;
    return fromTest(catalogueTest, !separateKit && isReportFamily(catalogueTest.domain) ? TEST_PRESENTATION[catalogueTest.domain] : null);
  }
  if (!opts.preview) return null;
  const family = REPORT_FAMILIES.find((f) => TEST_PRESENTATION[f].previewId === id);
  return family ? previewOnly(TEST_PRESENTATION[family]) : null;
}

/** Synthetic sample-report outline for the optional viewer. Illustrative structure only: no values, no real records. */
export interface SyntheticSample {
  title: string;
  notice: string;
  sections: { heading: string; body: string }[];
}

export function syntheticSample(family: ReportFamily): SyntheticSample | null {
  const p = TEST_PRESENTATION[family];
  if (p.sample.kind !== 'synthetic') return null;
  return {
    title: p.sample.title,
    /** Shown after a "Synthetic sample" label on both platforms. */
    notice: 'It shows the layout of a report only. It contains no real results and belongs to no one.',
    sections: [
      { heading: 'Summary', body: 'A short, plain-language overview of the reviewed findings appears here.' },
      { heading: 'Your microbial community', body: 'An overview of the groups detected in the sample, with how each is measured.' },
      { heading: 'What this can and can’t tell you', body: 'Method, limitations and when to talk to a clinician.' },
      { heading: 'Next steps', body: 'General, reviewed suggestions. Not a diagnosis or treatment plan.' },
    ],
  };
}

/** Public path of the synthetic sample PDF (web static asset), if one exists for this family. */
export const SAMPLE_PDF_PATH: Partial<Record<ReportFamily, string>> = {
  gut: '/samples/gut-sample-synthetic.pdf',
};
