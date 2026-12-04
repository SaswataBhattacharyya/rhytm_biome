'use client';
/* eslint-disable @next/next/no-img-element -- catalogue media are plain sized images (local preview assets or API URLs) */

/**
 * Detail image carousel (Relay 24; plan 39 "Customer copy and galleries").
 *
 * One stable 4:3 frame shared by Journey, kit and product details. A single
 * meaningful slide renders as a still with no controls. Several slides get:
 *  - Previous / Next chevrons on the left and right of the image, with
 *    accessible names and visible focus;
 *  - ArrowLeft / ArrowRight while focus is inside the carousel;
 *  - horizontal swipe on touch and pen (the frame keeps `touch-action: pan-y`,
 *    so vertical page scroll is untouched); a swipe never also opens a link,
 *    while a plain tap still opens the slide's item.
 * Each slide can link to its own item page; the caption carries the visible,
 * focusable link, so the image link is pointer-only.
 * Images mount for the current slide and the next one, so later slides load
 * only as the visitor approaches them. Missing or broken media fall back to
 * the branded panel in the same frame. The slide-and-fade is CSS only and is
 * removed under the site's Pause and reduced motion.
 */
import Link from 'next/link';
import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react';
import { PREVIEW_MEDIA_SCHEME, type Media } from '@rb-lab/shared';
import { Logo } from '../Logo';
import { useCatalog } from './CatalogContext';
import { mediaSrc } from './ProductMedia';

export type Slide = {
  key: string;
  /** null → branded fallback for this item. */
  media: Media | null;
  /** Item name, used for the caption, link and fallback label. */
  title: string;
  href?: string | null;
};

const mod = (i: number, n: number) => ((i % n) + n) % n;

/** Every usable image of one item as slides; an item without one still gets its branded slide. */
export function itemSlides(media: readonly Media[] | undefined, title: string, href?: string | null): Slide[] {
  const usable = (media ?? []).filter((m) => mediaSrc(m.url));
  return usable.length
    ? usable.map((m) => ({ key: m.id, media: m, title, href }))
    : [{ key: `fallback:${title}`, media: null, title, href }];
}

/** Review-only extra images (synthetic, already in the repo) to show multi-image behaviour before photography. */
export const GALLERY_PREVIEW_MEDIA: readonly Media[] = [1, 2, 3].map((n) => ({
  id: `gallery-preview-${n}`,
  url: `${PREVIEW_MEDIA_SCHEME}pouch-${n}`,
  width: 800,
  height: 600,
  alt_text: `Synthetic review image ${n} of 3, not product photography`,
}));

/** `?gallery=preview` (local design review only): adds the synthetic images above to galleries and Marketplace cards. */
export function useGalleryPreview() {
  const { source } = useCatalog();
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (process.env.NODE_ENV !== 'development') return;
    setOn(new URLSearchParams(window.location.search).get('gallery') === 'preview');
  }, []);
  return on && source?.mode === 'fixture';
}

function SlideImage({ slide, eager, onFail, failed }: { slide: Slide; eager: boolean; onFail: () => void; failed: boolean }) {
  const src = slide.media ? mediaSrc(slide.media.url) : null;
  if (!slide.media || !src || failed) {
    return (
      <div className="media-fallback" role="img" aria-label={`${slide.title}: no image yet`}>
        <Logo height={31} />
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={slide.media.alt_text}
      width={slide.media.width || 1200}
      height={slide.media.height || 900}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      draggable={false}
      onError={onFail}
    />
  );
}

export function MediaCarousel({ slides, label, className, itemCaption = true }: {
  slides: readonly Slide[];
  label: string;
  className?: string;
  /** false on an item's own page, where the heading already names it. */
  itemCaption?: boolean;
}) {
  const n = slides.length;
  const [idx, setIdx] = useState(0);
  const [reached, setReached] = useState(() => new Set([0, 1]));
  const [failed, setFailed] = useState<ReadonlySet<string>>(() => new Set());
  const [announce, setAnnounce] = useState('');
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);

  if (!n) return null;
  const activeIndex = Math.min(idx, n - 1);
  const current = slides[activeIndex];

  const go = (target: number) => {
    const next = mod(target, n);
    setIdx(next);
    setReached((seen) => new Set(seen).add(next).add(mod(next + 1, n)).add(mod(next - 1, n)));
    setAnnounce(`Image ${next + 1} of ${n}: ${slides[next].title}`);
  };

  const onKey = (e: KeyboardEvent) => {
    if (n < 2) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      go(activeIndex + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      go(activeIndex - 1);
    }
  };
  const onPointerDown = (e: PointerEvent) => {
    swiped.current = false;
    swipe.current = n > 1 && e.pointerType !== 'mouse' ? { x: e.clientX, y: e.clientY } : null;
  };
  const onPointerUp = (e: PointerEvent) => {
    const start = swipe.current;
    swipe.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      swiped.current = true;
      go(activeIndex + (dx < 0 ? 1 : -1));
    }
  };
  // A swipe ends with a click on the image link; swallow it so swiping never navigates.
  const onClickCapture = (e: MouseEvent) => {
    if (!swiped.current) return;
    swiped.current = false;
    e.preventDefault();
    e.stopPropagation();
  };

  const frame = (
    <div
      className="carousel-frame"
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={() => (swipe.current = null)}
      onClickCapture={onClickCapture}
    >
      {slides.map((s, i) => {
        const on = i === activeIndex;
        const image = reached.has(i) || on
          ? <SlideImage slide={s} eager={i === 0} failed={failed.has(s.key)} onFail={() => setFailed((f) => new Set(f).add(s.key))} />
          : null;
        return (
          <div key={s.key} className="carousel-slide" data-on={on || undefined} aria-hidden={!on || undefined} inert={!on}>
            {s.href ? (
              <Link href={s.href} className="carousel-link" tabIndex={-1} aria-hidden="true">
                {image}
              </Link>
            ) : image}
          </div>
        );
      })}
      {n > 1 ? (
        <>
          <button type="button" className="carousel-nav" data-dir="prev" onClick={() => go(activeIndex - 1)} aria-label={`Previous image (${mod(activeIndex - 1, n) + 1} of ${n})`}>
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path d="M14.5 5.5 8 12l6.5 6.5" /></svg>
          </button>
          <button type="button" className="carousel-nav" data-dir="next" onClick={() => go(activeIndex + 1)} aria-label={`Next image (${mod(activeIndex + 1, n) + 1} of ${n})`}>
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path d="M9.5 5.5 16 12l-6.5 6.5" /></svg>
          </button>
        </>
      ) : null}
    </div>
  );

  const caption = !itemCaption && n < 2 ? null : (
    <p className="carousel-caption">
      {n > 1 ? <span className="carousel-count" aria-hidden="true">{activeIndex + 1} / {n}</span> : null}
      {!itemCaption ? null : current.href
        ? <Link className="editorial-link" href={current.href}><span>{current.title}</span></Link>
        : <span>{current.title}</span>}
    </p>
  );

  if (n === 1) {
    return <div className={`carousel${className ? ` ${className}` : ''}`}>{frame}{caption}</div>;
  }
  return (
    <div className={`carousel${className ? ` ${className}` : ''}`} role="group" aria-roledescription="carousel" aria-label={label} onKeyDown={onKey}>
      {frame}
      {caption}
      <p className="sr-only" aria-live="polite" aria-atomic="true">{announce}</p>
    </div>
  );
}
