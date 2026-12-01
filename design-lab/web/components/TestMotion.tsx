'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { brandIcons, motionTest, testIntroMode, type TestIntroEntry } from '@rb-lab/shared';
import { usePrefs } from './PrefsProvider';
import styles from './TestMotion.module.css';

function BrandIcon({ name, size, turn }: { name: keyof typeof brandIcons; size: number; turn?: boolean }) {
  return (
    <span className={turn ? styles.turn : undefined} aria-hidden="true" style={{ display: 'inline-grid', width: size, height: size }}>
      {(['dots', 'arcs', 'core'] as const).map(layer => (
        <svg key={layer} className={styles[layer]} width={size} height={size} viewBox="0 0 100 100"
          focusable="false" dangerouslySetInnerHTML={{ __html: `<g fill="currentColor">${brandIcons[name][layer]}</g>` }} />
      ))}
    </span>
  );
}

function TestAnimation({ artwork, entry }: { artwork: NonNullable<ReturnType<typeof motionTest>>; entry: TestIntroEntry }) {
  const { testIntro } = usePrefs();
  const initial = useRef(testIntroMode(entry, testIntro, false)).current;
  const overlay = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = overlay.current;
    if (!node) return;
    // The CSS hides the overlay immediately on Pause/reduced motion. Remove it when its one visit ends.
    const timer = window.setTimeout(() => { node.hidden = true; }, 950);
    return () => window.clearTimeout(timer);
  }, []);
  const colors = { color: artwork.ink, backgroundColor: artwork.background };
  return (
    <>
      <span className={styles.tile} style={colors}><BrandIcon name={artwork.icon} size={68} turn={initial === 'header'} /></span>
      {initial === 'interstitial' && (
        <div aria-hidden="true" ref={overlay} className={styles.overlay} style={{ '--test-color': artwork.background, '--test-ink': artwork.ink } as CSSProperties}>
          <div className={styles.heroIcon}><BrandIcon name={artwork.icon} size={120} turn /></div>
          <span className={styles.label}>{artwork.name}</span>
        </div>
      )}
    </>
  );
}

export function TestMotion({ family, entry = 'account' }: { family: unknown; entry?: TestIntroEntry }) {
  const artwork = motionTest(family);
  return artwork && <TestAnimation key={artwork.name} artwork={artwork} entry={entry} />;
}
