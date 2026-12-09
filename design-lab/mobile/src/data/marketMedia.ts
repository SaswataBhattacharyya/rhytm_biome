/**
 * Relay 30 · Marketplace imagery, ported from the website
 * (web/lib/kitGalleryMedia.ts and web/lib/productGalleryMedia.ts) so the app
 * shows the same kit box mockup, product packshot and combo cover for the same
 * catalogue item. The WebPs are bundled copies of web/public/kit-gallery and
 * web/public/product-gallery (960 px kits, 720 px packshots). Uploaded
 * catalogue media still wins; items with no photo keep the brand fallback.
 */
import type { ImageSourcePropType } from 'react-native';
import { JOURNEY_BUNDLES, SAMPLE_KIT_PREVIEW_MEDIA, type Media, type Product } from '@rb-lab/shared';

/** Bundled art, keyed by the same public path the website serves. */
export const BUNDLED_MEDIA: Record<string, ImageSourcePropType> = {
  '/kit-gallery/acne-prone-skin.webp': require('../../assets/kit-gallery/acne-prone-skin.webp'),
  '/kit-gallery/foil-pouch.webp': require('../../assets/kit-gallery/foil-pouch.webp'),
  '/kit-gallery/glp-1-gut.webp': require('../../assets/kit-gallery/glp-1-gut.webp'),
  '/kit-gallery/gut-wellness.webp': require('../../assets/kit-gallery/gut-wellness.webp'),
  '/kit-gallery/high-protein-gut.webp': require('../../assets/kit-gallery/high-protein-gut.webp'),
  '/kit-gallery/intimate-health.webp': require('../../assets/kit-gallery/intimate-health.webp'),
  '/kit-gallery/scalp-health.webp': require('../../assets/kit-gallery/scalp-health.webp'),
  '/kit-gallery/scoop-tube.webp': require('../../assets/kit-gallery/scoop-tube.webp'),
  '/kit-gallery/skin-wellness.webp': require('../../assets/kit-gallery/skin-wellness.webp'),
  '/kit-gallery/swab-tube.webp': require('../../assets/kit-gallery/swab-tube.webp'),
  '/kit-gallery/vaginal-wellness.webp': require('../../assets/kit-gallery/vaginal-wellness.webp'),
  '/product-gallery/clear-gel.webp': require('../../assets/product-gallery/clear-gel.webp'),
  '/product-gallery/general-maintenance.webp': require('../../assets/product-gallery/general-maintenance.webp'),
  '/product-gallery/l-plantarum-chicory-fiber.webp': require('../../assets/product-gallery/l-plantarum-chicory-fiber.webp'),
  '/product-gallery/move-sachet.webp': require('../../assets/product-gallery/move-sachet.webp'),
  '/product-gallery/phgg-resistant-dextrin.webp': require('../../assets/product-gallery/phgg-resistant-dextrin.webp'),
  '/product-gallery/protein-pair-sachet.webp': require('../../assets/product-gallery/protein-pair-sachet.webp'),
  '/product-gallery/rhythm-intimate-gel.webp': require('../../assets/product-gallery/rhythm-intimate-gel.webp'),
  '/product-gallery/saccharomyces-boulardii.webp': require('../../assets/product-gallery/saccharomyces-boulardii.webp'),
  '/product-gallery/scalp-reset-serum.webp': require('../../assets/product-gallery/scalp-reset-serum.webp'),
  '/product-gallery/skin-care.webp': require('../../assets/product-gallery/skin-care.webp'),
  '/product-gallery/very-dry-skin-cream.webp': require('../../assets/product-gallery/very-dry-skin-cream.webp'),
};

const galleryImage = (id: string, alt_text: string): Media => ({
  id: `kit-gallery-${id}`,
  url: `/kit-gallery/${id}.webp`,
  width: 960,
  height: 960,
  alt_text,
});

const swabContents = [
  galleryImage('swab-tube', 'Collection swab inside a capped tube'),
  galleryImage('foil-pouch', 'Resealable silver foil pouch'),
];
const gutContents = [swabContents[1], galleryImage('scoop-tube', 'Collection scoop inside a capped tube')];

const kitGalleries = new Map<string, { covers: string[]; contents: Media[] }>([
  ['gut microbiome kit', { covers: ['gut-wellness', 'glp-1-gut', 'high-protein-gut'], contents: gutContents }],
  ['vaginal microbiome kit', { covers: ['vaginal-wellness', 'intimate-health'], contents: swabContents }],
  ['skin microbiome kit', { covers: ['skin-wellness', 'acne-prone-skin'], contents: swabContents }],
  ['scalp microbiome kit', { covers: ['scalp-health'], contents: swabContents }],
  ['couples intimate microbiome kit', { covers: [], contents: swabContents }],
]);

/** Same rules as the website: a shared kit uses the journey's cover when one is given. */
export function kitGalleryMedia(title: string, media: readonly Media[] = [], journey?: string): Media[] {
  const gallery = kitGalleries.get(title.trim().toLowerCase());
  if (!gallery) return [...media];
  const { covers, contents } = gallery;
  const cover = journey && covers.includes(journey) ? journey : covers[0];
  // Keep the catalogue's deliberate broken-image scenario intact.
  if (media.some((image) => image.id === SAMPLE_KIT_PREVIEW_MEDIA.id && image.url !== SAMPLE_KIT_PREVIEW_MEDIA.url)) return [...media];
  const existing = media.filter((image) => image.url !== SAMPLE_KIT_PREVIEW_MEDIA.url);
  if (!existing.length && cover) existing.push(galleryImage(cover, `Rhythm Biome ${title} box mockup`));
  return [...existing, ...contents.filter((image) => !existing.some(({ url }) => url === image.url))];
}

const packshots = new Set([
  'rhythm-intimate-gel', 'clear-gel', 'move-sachet', 'protein-pair-sachet', 'scalp-reset-serum',
  'l-plantarum-chicory-fiber', 'very-dry-skin-cream', 'general-maintenance',
  'saccharomyces-boulardii', 'skin-care', 'phgg-resistant-dextrin',
]);

const legacyBundleSlugs = new Set(Object.keys(JOURNEY_BUNDLES).map((key) => `${key}-bundle`));

/** The fixture `*-bundle` products the website keeps out of Marketplace (combos replace them). */
export function isLegacyFixtureBundle(product: Product) {
  return legacyBundleSlugs.has(product.slug) && product.skus.some(({ sku_code }) => sku_code === `PREVIEW-${product.slug.toUpperCase()}`);
}

export function productGalleryMedia(product: Product): Media[] {
  if (product.media.length || !packshots.has(product.slug)) return product.media;
  return [{
    id: `product-gallery-${product.slug}`,
    url: `/product-gallery/${product.slug}.webp`,
    width: 720,
    height: 720,
    alt_text: `Rhythm Biome ${product.title} packaging`,
  }];
}
