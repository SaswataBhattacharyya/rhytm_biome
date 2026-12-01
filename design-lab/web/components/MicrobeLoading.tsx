'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { MICROBE_LOADER_BODY, MICROBE_LOADER_INK, MICROBE_LOADER_RIM, MICROBE_STILL_PHASE,
  microbeLapMs, microbeLoaderArtwork, type MicrobeLoaderSize } from '@rb-lab/shared';
import styles from './MicrobeLoading.module.css';

export function MicrobeLoading({ children, active = true, announce = true, size = 'compact', payment = false }: {
  children: ReactNode;
  active?: boolean;
  announce?: boolean;
  size?: MicrobeLoaderSize;
  payment?: boolean;
}) {
  const art = microbeLoaderArtwork[size];
  const duration = microbeLapMs(payment);
  const icon = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const element = icon.current;
    if (!active || !element || !('IntersectionObserver' in window)) return;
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
        <svg ref={icon} className={styles.icon} width={art.size} height={art.size} viewBox="0 0 100 100" aria-hidden="true" focusable="false" style={{
          '--lap': `${duration}ms`,
          '--start': `${-duration * MICROBE_STILL_PHASE}ms`,
          '--rim-light': MICROBE_LOADER_RIM.light,
          '--rim-dark': MICROBE_LOADER_RIM.dark,
          '--ink-light': MICROBE_LOADER_INK.light,
          '--ink-dark': MICROBE_LOADER_INK.dark,
        } as CSSProperties}>
          <g className={styles.orbit}>
            {art.bubbles.map(bubble => (
              <circle key={bubble.r} {...bubble} fill="none" stroke="currentColor" strokeWidth={art.bubbleWidth} />
            ))}
            <g transform={`translate(50 ${art.y}) rotate(8)`}>
              <g className={styles.pulse}>
                {art.cilia.map(({ x, y, side, angleScale, lag, path }) => (
                  <g key={`${x}:${side}`} transform={`translate(${x} ${y}) rotate(${side * 90})`}>
                    <path className={styles.cilium} d={path} fill="none" stroke="currentColor" strokeWidth={art.ciliaWidth}
                      strokeLinecap="round" style={{ '--angle-scale': angleScale, '--lag': lag } as CSSProperties} />
                  </g>
                ))}
                <rect x={-art.rx} y={-art.ry} width={art.rx * 2} height={art.ry * 2} rx={art.ry}
                  fill={MICROBE_LOADER_BODY} stroke="currentColor" strokeWidth={art.rimWidth} />
                {art.interior && <g className={styles.interior}>
                  <path d={art.interior.membrane} fill="none" stroke="currentColor" strokeWidth={0.9} strokeLinecap="round" opacity={0.38} />
                  <path className={styles.nucleoid} d={art.interior.nucleoid} fill="none" strokeWidth={1.4} strokeLinejoin="round" />
                  {art.interior.granules.map(([cx, cy]) => <circle key={cx} cx={cx} cy={cy} r={0.8} opacity={0.6} />)}
                </g>}
              </g>
            </g>
          </g>
        </svg>
      ) : null}
      {children}
    </span>
  );
}
