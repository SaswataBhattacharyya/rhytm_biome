'use client';

/**
 * Variant B · Caption and image in motion (Relay 28).
 *
 * The homepage opens on the first featured headline (the page H1) with its
 * photo. One set of five real links (photo + headline share each destination)
 * renders as a readable in-flow list first. That list is what phones, touch
 * and smaller layouts, large text, short windows, system reduced motion, the
 * site's Pause motion setting and missing JavaScript get.
 *
 * On a wide desktop with a fine pointer the same list becomes a stage at the
 * top of the page. While the page is at its top, one intentional wheel,
 * trackpad or keyboard gesture plays one short GSAP timeline to the next or
 * previous scene, and that timeline always completes. The rest of the gesture
 * (including trackpad momentum) is absorbed so it cannot advance twice; a
 * fresh gesture advances again (and one started during the end of a
 * transition is queued). Before the first scene and after the last, the
 * gesture is left to native page scrolling. There is no body lock, no
 * scroll-jacking runway and nothing is fixed-position pinned.
 *
 * A transition: a few letters shared by both headlines flip and drop from the
 * outgoing headline into their places in the incoming one (whose layout is
 * already reserved, so the targets are exact). Their destination letters stay
 * hidden until the moving letters land, then the rest of the headline, its
 * line and CTA appear. The outgoing frame tips and drops away underneath while
 * the incoming frame settles into place on top behind an opaque wipe, so two
 * translucent photos are never stacked.
 *
 * Only the settled scene is interactive; the others are inert and hidden from
 * assistive technology, and nothing is clickable mid-transition. GSAP loads on
 * demand, only in stage mode. Listeners, timelines and inline styles are
 * reverted when the mode changes or the page unmounts.
 */
import Link from 'next/link';
import { Fragment, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { FEATURED_SCENES } from '../../lib/featuredScenes';
import { JourneyIcon } from '../catalog/JourneyImage';
import { WAYS_TO_START_ID } from '../HomeContent';
import styles from './ScrollFeature.module.css';

const SCENES = FEATURED_SCENES;
const LAST = SCENES.length - 1;
const STAGE_QUERY = '(min-width: 1100px) and (min-height: 640px) and (pointer: fine) and (prefers-reduced-motion: no-preference)';
const MAX_ROOT_FONT_PX = 19; // 200 % text or a large default font → in-flow list
const STORE_KEY = 'rb-home-b-scene';
/** The stage responds to gestures only while the page is within this share of a viewport of its top. */
const ENGAGE_SHARE = 0.25;
/** Wheel events further apart than this start a new gesture. */
const GESTURE_GAP_MS = 170;

// ------------------------------------------------------------------ mode

function stageEligible() {
  if (typeof window === 'undefined') return false;
  const root = document.documentElement;
  if (root.dataset.motion === 'paused') return false;
  if (!window.matchMedia(STAGE_QUERY).matches) return false;
  return parseFloat(getComputedStyle(root).fontSize) <= MAX_ROOT_FONT_PX;
}

function subscribeEligible(onChange: () => void) {
  const mql = window.matchMedia(STAGE_QUERY);
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });
  mql.addEventListener('change', onChange);
  window.addEventListener('resize', onChange);
  return () => {
    observer.disconnect();
    mql.removeEventListener('change', onChange);
    window.removeEventListener('resize', onChange);
  };
}

let lastPopAt = -Infinity;
if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => { lastPopAt = performance.now(); });
}
function isBackForward() {
  if (performance.now() - lastPopAt < 2000) return true;
  const nav = performance.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined;
  return nav?.type === 'back_forward' && performance.now() < 6000;
}

function takeStoredScene(): number | null {
  try {
    const value = Number(sessionStorage.getItem(STORE_KEY));
    sessionStorage.removeItem(STORE_KEY);
    return Number.isInteger(value) && value >= 0 && value <= LAST ? value : null;
  } catch {
    return null;
  }
}

// ------------------------------------------------------------------ glyphs

interface GlyphPair { from: number; to: number }

/** Up to `count` letters shared by both headlines, spread along the incoming one. */
function pickGlyphs(a: string, b: string, count = 3): GlyphPair[] {
  const used = new Set<number>();
  const taken = new Set<number>();
  const pairs: GlyphPair[] = [];
  const isLetter = (c: string) => /\p{L}/u.test(c);
  for (let k = 0; k < count; k++) {
    const goal = Math.round(((k + 0.5) / count) * (b.length - 1));
    const order = Array.from(b, (_, i) => i).sort((x, y) => Math.abs(x - goal) - Math.abs(y - goal));
    for (const to of order) {
      if (taken.has(to) || !isLetter(b[to])) continue;
      // Same letter and case, so the landed glyph is identical to its destination.
      const sources = Array.from(a, (_, i) => i).filter((i) => !used.has(i) && a[i] === b[to]);
      if (!sources.length) continue;
      const rel = to / Math.max(1, b.length - 1);
      sources.sort((x, y) => Math.abs(x / a.length - rel) - Math.abs(y / a.length - rel));
      used.add(sources[0]);
      taken.add(to);
      pairs.push({ from: sources[0], to });
      break;
    }
  }
  return pairs;
}

/** Headline split into per-letter spans (visual only; the text itself is in an sr-only twin). */
function SplitCaption({ text }: { text: string }) {
  let index = 0;
  const words = text.split(' ');
  return (
    <span className={styles.capVisual} aria-hidden="true">
      {words.map((word, w) => {
        const start = index;
        index += word.length + 1;
        return (
          <Fragment key={w}>
            {w > 0 ? ' ' : null}
            <span className={styles.word}>
              {Array.from(word, (ch, c) => (
                <span key={c} className={styles.ch} data-ch={start + c}>{ch}</span>
              ))}
            </span>
          </Fragment>
        );
      })}
    </span>
  );
}

function Chevron({ dir }: { dir: 'left' | 'right' | 'down' }) {
  const d = dir === 'left' ? 'M11 4.5 6.5 9l4.5 4.5' : dir === 'right' ? 'M7 4.5 11.5 9 7 13.5' : 'M4.5 7 9 11.5 13.5 7';
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true" focusable="false">
      <path d={d} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// ------------------------------------------------------------------ component

type Mover = { go: (dir: 1 | -1) => void };

export function ScrollFeature() {
  const eligible = useSyncExternalStore(subscribeEligible, stageEligible, () => false);
  const mode = eligible ? 'stage' : 'list';
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const glyphRef = useRef<HTMLDivElement>(null);
  const moverRef = useRef<Mover | null>(null);
  const [active, setActiveState] = useState(0);
  const [status, setStatus] = useState('');

  useEffect(() => {
    if (mode !== 'stage') return;
    const section = sectionRef.current;
    const stage = stageRef.current;
    const glyphLayer = glyphRef.current;
    if (!section || !stage || !glyphLayer) return;
    let cancelled = false;
    let cleanup = () => {};

    void import('gsap').then(({ gsap }) => {
      if (cancelled) return;
      const items = Array.from(section.querySelectorAll<HTMLElement>('[data-scene]'));
      const chars = (i: number) => Array.from(items[i].querySelectorAll<HTMLElement>('[data-ch]'));
      const parts = (i: number) => items[i].querySelectorAll<HTMLElement>('[data-part]');
      const frame = (i: number) => items[i].querySelector<HTMLElement>('[data-frame]')!;
      const link = (i: number) => items[i].querySelector<HTMLAnchorElement>('a');

      let current = 0;
      let anim: gsap.core.Timeline | null = null;
      let queued: 1 | -1 | 0 = 0;
      let endedAt = -Infinity;

      const prepare = (i: number) => {
        const img = items[i]?.querySelector('img');
        if (!img) return;
        img.loading = 'eager';
        void img.decode?.().catch(() => {});
      };

      // Only the settled scene is interactive; a link holding focus is never
      // made inert under the user (it stays until focus leaves it).
      const applyActive = (index: number) => {
        items.forEach((item, i) => {
          const keep = i === index || item.contains(document.activeElement);
          item.inert = !keep;
          if (keep) item.removeAttribute('aria-hidden');
          else item.setAttribute('aria-hidden', 'true');
          item.dataset.active = String(i === index);
        });
      };
      const setActive = (index: number) => {
        current = index;
        applyActive(index);
        setActiveState(index);
        prepare(index + 1);
        prepare(index - 1);
      };
      const onFocusOut = () => requestAnimationFrame(() => { if (!cancelled) applyActive(current); });
      section.addEventListener('focusout', onFocusOut);

      const ctx = gsap.context(() => {
        const stored = isBackForward() ? takeStoredScene() : (takeStoredScene(), null);
        const start = stored ?? 0;
        items.forEach((_, i) => {
          if (i === start) return;
          gsap.set(chars(i), { autoAlpha: 0 });
          gsap.set(parts(i), { autoAlpha: 0 });
          gsap.set(frame(i), { autoAlpha: 0 });
        });
        setActive(start);
        section.dataset.ready = 'true';
      }, stage);

      const engaged = () => window.scrollY <= window.innerHeight * ENGAGE_SHARE;

      const play = (to: number) => {
        const from = current;
        if (to < 0 || to > LAST || to === from) return false;
        const dir = to > from ? 1 : -1;
        const focusInside = items[from].contains(document.activeElement) && document.activeElement !== null
          && !(document.activeElement as HTMLElement).closest('[data-controls]');
        stage.dataset.moving = 'true';
        // Bring the whole stage into view if the page sits slightly below its top.
        if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: 'smooth' });
        setActive(to);
        if (focusInside) link(to)?.focus({ preventScroll: true });

        ctx.add(() => {
          const box = stage.getBoundingClientRect();
          const at = (el: HTMLElement) => {
            const r = el.getBoundingClientRect();
            return { x: r.left - box.left, y: r.top - box.top };
          };
          const src = chars(from);
          const dst = chars(to);
          const capPx = parseFloat(getComputedStyle(src[0] ?? stage).fontSize) || 48;
          const pairs = pickGlyphs(SCENES[from].caption, SCENES[to].caption);
          const pickedSrc = new Set(pairs.map((p) => p.from));
          const pickedDst = new Set(pairs.map((p) => p.to));
          const index = (el: HTMLElement) => Number(el.dataset.ch);
          const restSrc = src.filter((el) => !pickedSrc.has(index(el)));
          const restDst = dst.filter((el) => !pickedDst.has(index(el)));

          const tl = gsap.timeline({ defaults: { ease: 'power2.inOut' } });
          const FLIGHT = 0.6;
          let landEnd = 0.42;

          // Letters: lift, flip and drop into the reserved incoming headline.
          pairs.forEach((pair, k) => {
            const s = src.find((el) => index(el) === pair.from);
            const d = dst.find((el) => index(el) === pair.to);
            if (!s || !d) return;
            const a = at(s);
            const b = at(d);
            const cs = getComputedStyle(s);
            const glyph = document.createElement('span');
            glyph.className = styles.glyph;
            glyph.textContent = s.textContent;
            Object.assign(glyph.style, {
              fontFamily: cs.fontFamily, fontSize: cs.fontSize, fontWeight: cs.fontWeight,
              lineHeight: cs.lineHeight, letterSpacing: cs.letterSpacing, color: cs.color,
            });
            glyphLayer.appendChild(glyph);
            const t0 = 0.06 + k * 0.05;
            const land = t0 + FLIGHT;
            landEnd = Math.max(landEnd, land);
            const spin = (k % 2 ? -1 : 1) * dir;
            gsap.set(glyph, { x: a.x, y: a.y, autoAlpha: 0, transformPerspective: 500 });
            tl.set(glyph, { autoAlpha: 1 }, t0);
            tl.set(s, { autoAlpha: 0 }, t0);
            tl.to(glyph, {
              keyframes: [
                { x: a.x + (b.x - a.x) * 0.45, y: Math.min(a.y, b.y) - capPx * (0.7 + k * 0.15), rotationX: 180, rotation: spin * 10, duration: FLIGHT * 0.45, ease: 'sine.out' },
                { x: b.x, y: b.y, rotationX: 360, rotation: 0, duration: FLIGHT * 0.55, ease: 'power2.in' },
              ],
            }, t0);
            // Hand-off in a single frame: the destination letter appears exactly
            // as the moving one is removed, so the letter is never doubled.
            tl.set(d, { autoAlpha: 1 }, land);
            tl.call(() => glyph.remove(), undefined, land);
          });

          // The rest of the outgoing headline, line and CTA fall away.
          tl.to(restSrc, {
            autoAlpha: 0, y: capPx * 0.45, rotation: () => gsap.utils.random(-14, 14),
            duration: 0.24, ease: 'power2.in', stagger: { amount: 0.16, from: dir > 0 ? 'start' : 'end' },
          }, 0);
          tl.to(parts(from), { autoAlpha: 0, y: 10, duration: 0.2, ease: 'power1.in' }, 0);

          // Once the letters land, the rest of the incoming headline forms.
          tl.fromTo(restDst, { autoAlpha: 0, y: -capPx * 0.3 }, {
            autoAlpha: 1, y: 0, duration: 0.3, ease: 'power2.out', stagger: { amount: 0.18, from: 'start' },
          }, landEnd - 0.04);
          tl.fromTo(parts(to), { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.3, ease: 'power2.out', stagger: 0.05 }, landEnd + 0.06);

          // Frames: the outgoing one tips and drops away underneath; the incoming
          // one settles into place on top behind an opaque wipe.
          gsap.set(frame(from), { zIndex: 0 });
          gsap.set(frame(to), { zIndex: 1 });
          // The outgoing photo has faded completely before the incoming wipe is
          // more than a sliver, so two photos are never seen stacked.
          tl.to(frame(from), {
            rotation: -6 * dir, y: 90, xPercent: -3, duration: 0.36, ease: 'power2.in', transformOrigin: '30% 100%',
          }, 0.02);
          tl.to(frame(from), { autoAlpha: 0, duration: 0.3, ease: 'power1.in' }, 0.04);
          tl.fromTo(frame(to), { autoAlpha: 1, rotation: 4 * dir, y: -46, transformOrigin: '70% 0%' }, {
            rotation: 0, y: 0, duration: 0.7, ease: 'power3.out',
          }, 0.3);
          // The wipe clips the whole frame (photo and its backing plate together).
          // Starts as an empty band (so not even its shadow shows), all in px so it interpolates cleanly.
          const frameH = frame(to).offsetHeight;
          tl.fromTo(frame(to), { clipPath: `inset(-40px -40px ${frameH + 40}px -40px)` }, { clipPath: 'inset(-40px -40px -40px -40px)', duration: 0.5, ease: 'power2.inOut' }, 0.3);

          tl.eventCallback('onComplete', () => {
            // Settle inside the context, so a later revert also clears these.
            ctx.add(() => {
              gsap.set(restSrc, { clearProps: 'transform' });
              gsap.set([...parts(from)], { clearProps: 'transform' });
              gsap.set(frame(from), { autoAlpha: 0, clearProps: 'transform,zIndex' });
              gsap.set(src, { autoAlpha: 0 });
              gsap.set(frame(to), { clearProps: 'transform,zIndex,clipPath' });
            });
            anim = null;
            endedAt = performance.now();
            delete stage.dataset.moving;
            const next = queued;
            queued = 0;
            if (next) play(current + next);
          });
          anim = tl;
        });
        return true;
      };

      const go = (dir: 1 | -1) => {
        if (anim) {
          if (anim.progress() > 0.4) queued = dir;
          return;
        }
        if (play(current + dir)) setStatus(`${SCENES[current].solution}, ${current + 1} of ${SCENES.length}`);
      };
      moverRef.current = { go };

      // ---------------------------------------------------------- gestures
      let gesture: { t: number; abs: number; sign: number; scene: boolean } | null = null;
      const onWheel = (e: WheelEvent) => {
        if (e.ctrlKey) return;
        const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1;
        const dy = e.deltaY * unit;
        if (!dy || Math.abs(e.deltaX * unit) > Math.abs(dy)) return;
        const sign = Math.sign(dy) as 1 | -1;
        const abs = Math.abs(dy);
        const now = e.timeStamp;
        const g = gesture;
        // A new gesture: a pause, a change of direction, or (once the last
        // transition has finished) a clear new push on top of decaying momentum.
        const fresh = !g || now - g.t > GESTURE_GAP_MS || sign !== g.sign
          || (!anim && performance.now() - endedAt > 80 && abs >= 12 && abs > g.abs * 1.5 + 4);
        if (fresh) {
          const target = current + sign;
          const scene = engaged() && target >= 0 && target <= LAST;
          gesture = { t: now, abs, sign, scene };
          if (scene) {
            if (anim) { if (anim.progress() > 0.4) queued = sign; } else play(target);
          }
        } else {
          g.t = now;
          g.abs = abs;
        }
        if (gesture?.scene) e.preventDefault();
      };
      const onKey = (e: KeyboardEvent) => {
        if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || !engaged()) return;
        const target = e.target as HTMLElement | null;
        if (target?.closest('input, textarea, select, [contenteditable="true"], [role="dialog"]')) return;
        let dir: 1 | -1 | 0 = 0;
        if (e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey)) dir = 1;
        else if (e.key === 'ArrowUp' || e.key === 'PageUp' || (e.key === ' ' && e.shiftKey)) dir = -1;
        if (!dir || (e.key === ' ' && target?.closest('button, a'))) return;
        const to = current + dir;
        if (to < 0 || to > LAST) return; // native scrolling at both ends
        e.preventDefault();
        if (!e.repeat) go(dir);
      };
      window.addEventListener('wheel', onWheel, { passive: false });
      window.addEventListener('keydown', onKey);

      // Text metrics change once the brand font arrives; positions are measured
      // at the start of each transition, so nothing needs re-measuring here.
      cleanup = () => {
        moverRef.current = null;
        window.removeEventListener('wheel', onWheel);
        window.removeEventListener('keydown', onKey);
        section.removeEventListener('focusout', onFocusOut);
        ctx.revert(); // reverts a running transition too
        anim = null;
        // Belt and braces: leave no animated inline styles behind for the list
        // (the frames keep only their --ratio/--r custom properties).
        section.querySelectorAll<HTMLElement>('[data-ch], [data-part], [data-frame]').forEach((el) => {
          for (const prop of ['visibility', 'opacity', 'transform', 'translate', 'rotate', 'scale', 'z-index', 'clip-path', 'transform-origin']) {
            el.style.removeProperty(prop);
          }
        });
        glyphLayer.replaceChildren();
        delete stage.dataset.moving;
        delete section.dataset.ready;
        items.forEach((item) => {
          item.inert = false;
          item.removeAttribute('aria-hidden');
          delete item.dataset.active;
        });
        // Back in the list, keep the scene the visitor was looking at in view.
        // (The list is already committed when this cleanup runs.)
        if (current > 0 && section.isConnected) items[current]?.scrollIntoView({ block: 'center' });
        setActiveState(0);
      };
    });

    return () => {
      cancelled = true;
      cleanup();
    };
  }, [mode]);

  const remember = (index: number) => {
    try { sessionStorage.setItem(STORE_KEY, String(index)); } catch { /* storage unavailable */ }
  };

  return (
    <section ref={sectionRef} className={styles.feature} data-mode={mode} aria-label="Featured solutions">
      <div ref={stageRef} className={styles.stage}>
        <a href={`#${WAYS_TO_START_ID}`} className={styles.skip}>Skip to ways to start</a>
        <ol className={styles.items}>
          {SCENES.map((scene, i) => {
            const Heading = i === 0 ? 'h1' : 'h2';
            return (
              <li key={scene.slug} className={styles.item} data-scene={i} data-journey={scene.journey}>
                <Link href={scene.href} className={styles.link}
                  aria-labelledby={`fs-${scene.slug} fs-${scene.slug}-solution`} aria-describedby={`fs-${scene.slug}-line`}
                  onClick={() => remember(i)}>
                  <span className={styles.copy}>
                    <Heading id={i === 0 ? 'hero-title' : undefined} className={styles.caption}>
                      <span id={`fs-${scene.slug}`} className="sr-only">{scene.caption}</span>
                      <SplitCaption text={scene.caption} />
                    </Heading>
                    <span id={`fs-${scene.slug}-solution`} className="sr-only">{scene.solution}</span>
                    <span id={`fs-${scene.slug}-line`} className={styles.line} data-part="">{scene.line}</span>
                    <span className={styles.cta} data-part="" aria-hidden="true">
                      View solution
                      <Chevron dir="right" />
                    </span>
                  </span>
                  <span className={styles.frame} data-frame=""
                    style={{ ['--ratio' as string]: `${scene.image.width} / ${scene.image.height}`, ['--r' as string]: String(scene.image.width / scene.image.height) }}>
                    <span className={styles.plate} aria-hidden="true" />
                    <span className={styles.mat} data-mat="">
                      <span className={styles.fallback}><JourneyIcon slug={scene.journey} /></span>
                      {/* eslint-disable-next-line @next/next/no-img-element -- supplied WebP at its own proportions */}
                      <img className={styles.photo} src={scene.image.src} width={scene.image.width} height={scene.image.height}
                        srcSet={scene.image.smallSrc ? `${scene.image.smallSrc} 720w, ${scene.image.src} ${scene.image.width}w` : undefined}
                        sizes={scene.image.smallSrc ? '(min-width: 1440px) 860px, (min-width: 900px) 60vw, (min-width: 760px) 83vw, 100vw' : undefined}
                        alt={scene.image.alt} loading={i === 0 ? 'eager' : 'lazy'} fetchPriority={i === 0 ? 'high' : 'low'}
                        decoding={i === 0 ? 'sync' : 'async'} style={{ objectPosition: scene.image.position }}
                        onError={(e) => { e.currentTarget.hidden = true; }} />
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
        {mode === 'stage' ? (
          <div className={styles.controls} data-controls="">
            <button type="button" className={styles.arrow} aria-label="Previous solution" aria-disabled={active === 0 || undefined}
              onClick={() => moverRef.current?.go(-1)}>
              <Chevron dir="left" />
            </button>
            <button type="button" className={styles.arrow} aria-label="Next solution" aria-disabled={active === LAST || undefined}
              onClick={() => moverRef.current?.go(1)}>
              <Chevron dir="right" />
            </button>
            <p className="sr-only" aria-live="polite">{status}</p>
          </div>
        ) : null}
        <div ref={glyphRef} className={styles.glyphs} aria-hidden="true" />
      </div>
    </section>
  );
}
