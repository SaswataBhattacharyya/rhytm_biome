import { JOURNEY_BUNDLES, type Media, type Product } from '@rb-lab/shared';

const packshots = new Set([
  'rhythm-intimate-gel', 'clear-gel', 'move-sachet', 'protein-pair-sachet', 'scalp-reset-serum',
  'l-plantarum-chicory-fiber', 'very-dry-skin-cream', 'general-maintenance',
  'saccharomyces-boulardii', 'skin-care', 'phgg-resistant-dextrin',
]);

const legacyBundleSlugs = new Set(Object.keys(JOURNEY_BUNDLES).map((key) => `${key}-bundle`));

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
