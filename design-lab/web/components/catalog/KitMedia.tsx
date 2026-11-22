'use client';
/* eslint-disable @next/next/no-img-element -- catalogue media are plain sized images (local preview assets or API URLs) */

/**
 * Kit imagery (Relay 09, plan 35 "Test family and detail"; Relay 12 cards).
 * Uses the first usable image; when there is none, or it fails to load, the
 * branded fallback takes its place in the same reserved 4:3 box on cards and
 * detail, so nothing shifts. Owner images drop into this slot unchanged.
 * Preview illustrations carry a visible "Synthetic illustration" label.
 */
import { useState } from 'react';
import { PREVIEW_MEDIA_SCHEME, type Media } from '@rb-lab/shared';
import { Logo } from '../Logo';
import { mediaSrc } from './ProductMedia';

function firstUsable(media: readonly Media[] | undefined) {
  for (const m of media ?? []) {
    const src = mediaSrc(m.url);
    if (src) return { m, src, synthetic: m.url.startsWith(PREVIEW_MEDIA_SCHEME) };
  }
  return null;
}

/** Reserved 4:3 image slot for a test card (decorative: the card's text names the test). */
export function KitCardMedia({ media }: { media: readonly Media[] | undefined }) {
  const pick = firstUsable(media);
  const [failed, setFailed] = useState(false);
  return (
    <span className="test-card-media" aria-hidden="true">
      {!pick || failed ? (
        <span className="test-card-fallback">
          <Logo height={31} />
        </span>
      ) : (
        <img src={pick.src} alt="" width={pick.m.width || 1200} height={pick.m.height || 900} loading="lazy" decoding="async" onError={() => setFailed(true)} />
      )}
    </span>
  );
}

/** Detail image in the same reserved slot, with alt text or a named fallback. */
export function KitImage({ media, title }: { media: readonly Media[] | undefined; title: string }) {
  const pick = firstUsable(media);
  const [failed, setFailed] = useState(false);
  if (!pick || failed) {
    return (
      <figure className="kit-image">
        <div className="media-fallback" role="img" aria-label={`${title} — no image yet`}>
          <Logo height={31} />
        </div>
      </figure>
    );
  }
  return (
    <figure className="kit-image">
      <img
        src={pick.src}
        alt={pick.m.alt_text}
        width={pick.m.width || 1200}
        height={pick.m.height || 900}
        decoding="async"
        onError={() => setFailed(true)}
      />
      {pick.synthetic ? <figcaption className="kit-image-label">Synthetic illustration · not the final kit</figcaption> : null}
    </figure>
  );
}
