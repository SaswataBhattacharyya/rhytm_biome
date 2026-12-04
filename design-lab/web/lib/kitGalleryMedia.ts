import { SAMPLE_KIT_PREVIEW_MEDIA, type Media } from '@rb-lab/shared';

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
const gutContents = [
  swabContents[1],
  galleryImage('scoop-tube', 'Collection scoop inside a capped tube'),
];

const kitGalleries = new Map([
  ['gut microbiome kit', { covers: ['gut-wellness', 'glp-1-gut', 'high-protein-gut'], contents: gutContents }],
  ['vaginal microbiome kit', { covers: ['vaginal-wellness', 'intimate-health'], contents: swabContents }],
  ['skin microbiome kit', { covers: ['skin-wellness', 'acne-prone-skin'], contents: swabContents }],
  ['scalp microbiome kit', { covers: ['scalp-health'], contents: swabContents }],
  ['couples intimate microbiome kit', { covers: [], contents: swabContents }],
]);

/** Shared kits use the wellness cover when opened without a matching journey. */
export function kitGalleryMedia(title: string, media: readonly Media[] = [], journey?: string): Media[] {
  const gallery = kitGalleries.get(title.trim().toLowerCase());
  if (!gallery) return [...media];

  const { covers, contents } = gallery;
  const cover = journey && covers.includes(journey) ? journey : covers[0];
  // Keep the catalogue's deliberate broken-image scenario intact.
  if (media.some((image) => image.id === SAMPLE_KIT_PREVIEW_MEDIA.id && image.url !== SAMPLE_KIT_PREVIEW_MEDIA.url)) return [...media];

  // Keep uploaded catalogue photography. The old bundled gut illustration was a placeholder.
  const existing = media.filter((image) => image.url !== SAMPLE_KIT_PREVIEW_MEDIA.url);
  if (!existing.length && cover) existing.push(galleryImage(cover, `Rhythm Biome ${title} box mockup`));
  return [...existing, ...contents.filter((image) => !existing.some(({ url }) => url === image.url))];
}
