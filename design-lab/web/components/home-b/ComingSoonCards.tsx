/**
 * Coming soon cards (Relay 28 §3), straight after the featured scenes on the
 * Variant B homepage. Each card is one link: image, a visible Coming soon
 * label, title and caption. Scalp keeps its full page and purchase preview;
 * Baby Health and Pet Health open their holding pages.
 *
 * Frames are 3:2, the collage's own proportions, so the Scalp collage shows
 * all four tiles; the tall report artwork is cropped to its subject.
 */
import Link from 'next/link';
import { COMING_SOON_CARDS } from '../../lib/featuredScenes';
import styles from './ComingSoonCards.module.css';

export function ComingSoonCards() {
  return (
    <section className={styles.section} aria-labelledby="soon-cards-title">
      <h2 id="soon-cards-title" className={styles.title}>Coming soon</h2>
      <ul className={styles.grid}>
        {COMING_SOON_CARDS.map((card) => (
          <li key={card.key}>
            <Link href={card.href} className={styles.card} aria-labelledby={`soon-${card.key}`} aria-describedby={`soon-${card.key}-caption soon-${card.key}-badge`}>
              <span className={styles.frame} data-report-art={card.key !== 'scalp' || undefined}>
                {/* eslint-disable-next-line @next/next/no-img-element -- supplied WebP */}
                <img className={styles.image} src={card.image.src} width={card.image.width} height={card.image.height}
                  alt={card.image.alt} loading="lazy" decoding="async" style={{ objectPosition: card.image.position }} />
                <span id={`soon-${card.key}-badge`} className={`soon-badge ${styles.badge}`}>Coming soon</span>
              </span>
              <span className={styles.text}>
                <span id={`soon-${card.key}`} className={styles.name}><span>{card.title}</span></span>
                <span id={`soon-${card.key}-caption`} className={styles.caption}>{card.caption}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
