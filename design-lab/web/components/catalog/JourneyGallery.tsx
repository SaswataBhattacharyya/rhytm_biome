'use client';

import { useState } from 'react';
import type { Media } from '@rb-lab/shared';
import { GALLERY_PREVIEW_MEDIA, itemSlides, MediaCarousel, useGalleryPreview } from './MediaCarousel';

const modes = [
  { key: 'kit', label: 'Kit only' },
  { key: 'product', label: 'Product only' },
  { key: 'combo', label: 'Kit + products' },
  { key: 'yearly', label: 'Yearly' },
] as const;

export function JourneyGallery({ kitTitle, kitHref, media, products, hasProductOnly }: {
  kitTitle: string;
  kitHref: string | null;
  media?: readonly Media[];
  products: readonly { title: string; href: string; media: Media[] }[];
  hasProductOnly: boolean;
}) {
  const [mode, setMode] = useState<(typeof modes)[number]['key']>('combo');
  const preview = useGalleryPreview();
  const kitMedia = preview ? [...(media ?? []), ...GALLERY_PREVIEW_MEDIA.slice(0, 2)] : media;
  const slides = [
    ...(mode !== 'product' ? itemSlides(kitMedia, kitTitle, kitHref) : []),
    ...(mode !== 'kit' ? products.flatMap(({ media, title, href }) => itemSlides(media, title, href)) : []),
  ];

  return (
    <div className="journey-gallery">
      {products.length > 0 && (
        <div className="journey-actions journey-gallery-modes" role="group" aria-label="Show images for">
          {modes.filter(({ key }) => key !== 'product' || hasProductOnly).map(({ key, label }) => (
            <button key={key} type="button" aria-pressed={mode === key} onClick={() => setMode(key)}
              className={`btn ${mode === key ? 'btn-primary' : 'btn-secondary'}`}>
              {label}
            </button>
          ))}
        </div>
      )}
      <MediaCarousel key={mode} slides={slides} label="Journey kit and product images" />
    </div>
  );
}
