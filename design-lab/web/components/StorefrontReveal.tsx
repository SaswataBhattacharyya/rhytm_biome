'use client';

/**
 * Shared storefront entrance (Relay 25; plan 26 "Rhythm Biome motion for web and app").
 *
 * Mount once per page. Elements marked `data-enter="intro"` animate on first paint.
 * For other elements marked `data-enter`, hold back only those below the
 * viewport, then reveal each one
 * the first time it enters view: a soft fade with a 6 px upward settle
 * (~300 ms, cubic-bezier(0.2, 0.7, 0.2, 1)). Items that enter together are
 * staggered by 45 ms, capped at 90 ms. One IntersectionObserver serves the
 * whole page and disconnects once every item has been shown.
 *
 * Content is never hidden unless all of these hold: JavaScript ran, an
 * IntersectionObserver exists, motion is allowed (no Pause, no reduced
 * motion), and the visit is not a Back/Forward restoration. Anything already
 * in view, inside a #hash target, or receiving focus is shown at once.
 * Items added later are not held back, and a change of `resultsKey` (for
 * example the Marketplace filter) shows everything still held at once.
 */
import { useEffect, useRef } from 'react';
import { motionAllowed } from './trust/useTrust';

const STAGGER_MS = 45;
const MAX_DELAY_MS = 90;

/** Time of the latest Back/Forward navigation, so a restored scroll position is shown as it was. */
let lastPopAt = -Infinity;
if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    lastPopAt = performance.now();
  });
}

function isRestoredVisit() {
  if (performance.now() - lastPopAt < 1500) return true;
  const nav = performance.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined;
  return nav?.type === 'back_forward' && performance.now() < 4000;
}

export function StorefrontReveal({ resultsKey }: { resultsKey?: string } = {}) {
  const releaseAll = useRef<() => void>(() => {});
  const firstKey = useRef(resultsKey);

  // Filter results appear immediately: release anything still held back.
  useEffect(() => {
    if (resultsKey !== firstKey.current) releaseAll.current();
  }, [resultsKey]);

  useEffect(() => {
    let pending: HTMLElement[] = [];
    const entering = new Set<HTMLElement>();
    let io: IntersectionObserver | null = null;
    let frame = 0;

    const finish = (el: HTMLElement) => {
      entering.delete(el);
      el.dataset.enter = 'settled';
      el.style.removeProperty('--enter-delay');
    };
    const start = (el: HTMLElement) => {
      entering.add(el);
      el.dataset.enter = 'in';
    };
    const onAnimationEnd = (event: AnimationEvent) => {
      const el = event.target as HTMLElement;
      if (event.animationName === 'rb-enter' && entering.has(el)) finish(el);
    };
    const release = (els: HTMLElement[], animate: boolean) => {
      els.forEach((el) => {
        io?.unobserve(el);
        if (animate) start(el);
        else finish(el);
      });
      pending = pending.filter((el) => !els.includes(el));
      if (!pending.length) io?.disconnect();
    };

    /** Everything inside the current #hash target appears at once (direct link or in-page anchor). */
    const releaseHashTarget = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      const target = id ? document.getElementById(id) : null;
      if (!target) return;
      const scope = target.closest('section') ?? target;
      release(pending.filter((el) => scope.contains(el)), false);
    };

    const onFocusIn = (e: FocusEvent) => {
      const el = (e.target as Element | null)?.closest<HTMLElement>('[data-enter="pending"]');
      if (el) release([el], false);
    };
    releaseAll.current = () => {
      cancelAnimationFrame(frame);
      release([...pending], false);
    };
    const onPause = () => {
      if (motionAllowed()) return;
      cancelAnimationFrame(frame);
      release([...pending], false);
      entering.forEach(finish);
    };

    const allowMotion = motionAllowed() && !isRestoredVisit();
    document.querySelectorAll<HTMLElement>('[data-enter="intro"]').forEach((el) => {
      if (allowMotion && el.getAnimations().some((animation) => animation.playState === 'running')) {
        entering.add(el);
      } else {
        finish(el);
      }
    });

    // Measure after layout and any hash jump, before the first paint of the held state.
    frame = requestAnimationFrame(() => {
      if (!allowMotion || !motionAllowed() || typeof IntersectionObserver === 'undefined') return;
      const fold = window.innerHeight;
      const items = Array.from(document.querySelectorAll<HTMLElement>('[data-enter]')).filter((el) => el.dataset.enter === undefined || el.dataset.enter === '');
      pending = items.filter((el) => el.getBoundingClientRect().top >= fold);
      if (!pending.length) return;
      pending.forEach((el) => (el.dataset.enter = 'pending'));
      releaseHashTarget();

      io = new IntersectionObserver(
        (entries) => {
          const entering = entries
            .filter((e) => e.isIntersecting && (e.target as HTMLElement).dataset.enter === 'pending')
            .map((e) => e.target as HTMLElement)
            .sort((a, b) => {
              const ra = a.getBoundingClientRect();
              const rb = b.getBoundingClientRect();
              return ra.top - rb.top || ra.left - rb.left;
            });
          // A fast fling can jump straight past items: show those already above the viewport as they are.
          const passed = pending.filter((el) => !entering.includes(el) && el.getBoundingClientRect().bottom <= 0);
          if (passed.length) release(passed, false);
          if (!entering.length) return;
          if (!motionAllowed()) return release(entering, false);
          entering.forEach((el, i) => el.style.setProperty('--enter-delay', `${Math.min(i * STAGGER_MS, MAX_DELAY_MS)}ms`));
          release(entering, true);
        },
        { rootMargin: '0px 0px -6% 0px', threshold: 0.01 },
      );
      pending.forEach((el) => io!.observe(el));
    });

    const motionObserver = new MutationObserver(onPause);
    motionObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    reduce.addEventListener('change', onPause);
    window.addEventListener('hashchange', releaseHashTarget);
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('animationend', onAnimationEnd);
    document.addEventListener('visibilitychange', onPause);

    return () => {
      cancelAnimationFrame(frame);
      io?.disconnect();
      motionObserver.disconnect();
      reduce.removeEventListener('change', onPause);
      window.removeEventListener('hashchange', releaseHashTarget);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('animationend', onAnimationEnd);
      document.removeEventListener('visibilitychange', onPause);
      // Never leave content hidden after unmount.
      pending.forEach(finish);
      entering.forEach((el) => {
        if (el.dataset.enter !== 'intro') finish(el);
      });
      releaseAll.current = () => {};
    };
  }, []);

  return null;
}
