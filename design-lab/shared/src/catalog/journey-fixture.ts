import { JOURNEY_BUNDLES } from '../storefront/journeys';
import type { Product, TestType } from './types';

export const SCALP_KIT_ID = 'a2000000-0000-4000-8000-000000000003';
export const COUPLES_KIT_ID = 'a2000000-0000-4000-8000-000000000004';

// Sandbox prices exercise the cart. Published listings come from the API.
const kits = [
  ['a2000000-0000-4000-8000-000000000001', 'skin', 'Skin Microbiome Kit', 'Skin swab', 'An at-home swab for a report on the microbes on your skin. This kit is used for Acne-Prone Skin and Skin Wellness.', 249900],
  ['a2000000-0000-4000-8000-000000000002', 'vaginal', 'Vaginal Microbiome Kit', 'Vaginal swab', 'An at-home vaginal swab for one person. Use this kit for Vaginal Wellness or the Individual option in Intimate Health.', 1199900],
  [SCALP_KIT_ID, 'skin', 'Scalp Microbiome Kit', 'Scalp swab', 'An at-home scalp swab for a report on the microbes on your scalp. The Scalp Health journey pairs testing with optional check-ins about things like itching and flaking.', 249900],
  [COUPLES_KIT_ID, 'vaginal', 'Couples Intimate Microbiome Kit', 'Vaginal and penile swabs', 'The Couples option in Intimate Health includes a separate sample pack for each partner. One collects a vaginal sample and the other collects a penile sample.', 1599900],
] as const;

export const JOURNEY_FIXTURE_TESTS: TestType[] = kits.map(([id, domain, title, specimen_type, description, price_paise], index) => ({
  id, domain, title, specimen_type, description, price_paise,
  version_id: `a2000000-0000-4000-8000-00000000001${index + 1}`,
  currency: 'INR',
  eligibility_summary: '',
}));

const products = [
  ['rhythm-intimate-gel', 'External Intimate Care', 'An external personal care product for Vaginal Wellness and the vaginal participant in Intimate Health.'],
  ['clear-gel', 'Clear Gel', 'A skincare gel for the Acne-Prone Skin journey.'],
  ['move-sachet', 'Move Sachet', 'The sachet paired with the Gut Microbiome Kit in the GLP-1 gut journey.'],
  ['protein-pair-sachet', 'Protein Pair Sachet', 'A sachet in the High-Protein Gut Health range, for people whose routine includes a high-protein diet or protein supplements.'],
  ['scalp-reset-serum', 'Scalp Reset Serum', 'A serum in the Scalp Health range, alongside at-home scalp testing and optional check-ins.'],
  ...Object.entries(JOURNEY_BUNDLES).map(([slug, { title, description }]) => [`${slug}-bundle`, title, description]),
  ['l-plantarum-chicory-fiber', 'L-plantarum and Chicory Fiber', 'The product paired with the Gut Microbiome Kit in Gut Wellness.'],
  ['very-dry-skin-cream', 'Very Dry Skin Cream', 'A topical cream for dry skin, paired with Skin Care in Skin Wellness.'],
  ['general-maintenance', 'General Maintenance', 'A standalone Rhythm Biome personal care product.'],
  ['saccharomyces-boulardii', 'Saccharomyces boulardii', 'A standalone product containing Saccharomyces boulardii yeast.'],
  ['skin-care', 'Skin Care', 'A topical product paired with Very Dry Skin Cream in Skin Wellness.'],
  ['phgg-resistant-dextrin', 'PHGG and Resistant Dextrin', 'A standalone fibre sachet containing partially hydrolysed guar gum and resistant dextrin.'],
];

export const JOURNEY_FIXTURE_PRODUCTS: Product[] = products.map(([slug, title, description], index) => {
  const suffix = String(index + 1).padStart(12, '0');
  return {
    id: `b2000000-0000-4000-8000-${suffix}`,
    slug, title, description, version: 1, media: [],
    skus: [{
      id: `b2100000-0000-4000-8000-${suffix}`, sku_code: `PREVIEW-${slug.toUpperCase()}`,
      format: 'Pack', size_label: 'Single', price_paise: index < 5 ? 49900 : 89900, currency: 'INR', available: true,
    }],
  };
});
