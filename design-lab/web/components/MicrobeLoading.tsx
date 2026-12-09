'use client';

/**
 * Shared web wait indicator (premium website plan, "Main Rhythm Biome loading
 * animation"). The component keeps its historical name and props so every
 * caller keeps its status text, live region, payment and inactive states.
 *
 * The art is the official master Rhythm Biome icon from `brandIcons.master`
 * (verified against RhythmBiome_Logo_System_v4 for the native launch). Its
 * three layers are stacked SVGs: the 18 outer dots turn +120°, the three arcs
 * turn −120° and the centre stays fixed (BRAND_MOTION_CLAUDE_RESULT §1). Both
 * outer layers repeat every 120°, so each turn ends exactly on the still logo.
 * Rhythm: 900 ms turn + 300 ms rest = 1.2 s, as in the native waiting loop.
 *
 * It renders only while a caller is actually waiting, so a fast load never
 * shows it. The mark fades in after a short delay to avoid a flash on quick
 * waits. It is still with Pause motion or reduced motion, and stops offscreen
 * and in a background tab.
 */
import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { brandIcons, brandMotion } from '@rb-lab/shared';
import styles from './MicrobeLoading.module.css';

export type BrandLoaderSize = 'compact' | 'large';

const SIZE: Record<BrandLoaderSize, number> = { compact: 24, large: 64 };
const LAYERS = ['dots', 'arcs', 'core'] as const;

export function MicrobeLoading({ children, active = true, announce = true, size = 'compact', payment = false }: {
  children: ReactNode;
  active?: boolean;
  announce?: boolean;
  size?: BrandLoaderSize;
  payment?: boolean;
}) {
  const px = SIZE[size];
  const rhythm = payment && brandMotion.paymentLap === 'calm' ? 1600 : 1200;
  const icon = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const element = icon.current;
    if (!active || !element) return;
    if (!('IntersectionObserver' in window)) {
      element.dataset.playing = 'true';
      return;
    }
    let visible = false;
    const update = () => {
      element.dataset.playing = String(visible && !document.hidden);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    observer.observe(element);
    document.addEventListener('visibilitychange', update);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', update);
    };
  }, [active]);

  return (
    <span className={size === 'large' ? `${styles.status} ${styles.large}` : styles.status} role={announce ? 'status' : undefined}>
      {active ? (
        <span ref={icon} className={styles.icon} aria-hidden="true" data-brand-loader=""
          style={{ '--mark': `${px}px`, '--rhythm': `${rhythm}ms` } as CSSProperties}>
          {LAYERS.map((layer) => (
            <svg key={layer} className={styles[layer]} width={px} height={px} viewBox="0 0 100 100" focusable="false"
              dangerouslySetInnerHTML={{ __html: `<g fill="currentColor">${brandIcons.master[layer]}</g>` }} />
          ))}
        </span>
      ) : null}
      {children}
    </span>
  );
}

/** Preferred name for new callers. */
export const BrandLoading = MicrobeLoading;
