'use client';

/**
 * Floating support launcher (Relay 28 §4) on public storefront pages: the
 * official Rhythm Biome icon (`brandIcons.master`) as a small button labelled
 * “Chat with us”. Opening plays the logo's loading motif once (dots +120°,
 * arcs −120°, which ends on the still logo); closing reverses it once. Both
 * are still under Pause motion or system reduced motion.
 *
 * The panel is non-modal. For this frontend preview it points to the existing
 * FAQs & Support page; no chat service is contacted. Escape, the close button,
 * the launcher or a click outside closes it, and focus returns to the launcher.
 */
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';
import { brandIcons, supportWhatsAppUrl } from '@rb-lab/shared';
import styles from './SupportLauncher.module.css';

const LAYERS = ['dots', 'arcs', 'core'] as const;
/** Relay 31: one configured company WhatsApp Business number (same rule as the app); FAQs & Support stays the fallback. */
const WHATSAPP = supportWhatsAppUrl(process.env.NEXT_PUBLIC_RB_WHATSAPP_NUMBER);
/** Account, staff, checkout and sign-in flows keep their own help and controls. */
const HIDDEN = /^\/(admin|account|checkout|sign-in|orders)(\/|$)/;

export function SupportLauncher() {
  const pathname = usePathname() ?? '/';
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const id = useId();

  // Close on navigation.
  useEffect(() => { setOpen(false); }, [pathname]);

  useEffect(() => {
    if (!open) return;
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      setOpen(false);
      button.current?.focus();
    };
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [open]);

  if (HIDDEN.test(pathname)) return null;

  const close = () => {
    setOpen(false);
    button.current?.focus();
  };

  return (
    <div ref={root} className={styles.root} data-open={open || undefined}>
      {open ? (
        <div ref={panel} id={`${id}-panel`} className={styles.panel} role="dialog" aria-labelledby={`${id}-title`} tabIndex={-1}>
          <div className={styles.head}>
            <h2 id={`${id}-title`} className={styles.title}>How can we help?</h2>
            <button type="button" className={styles.close} aria-label="Close" onClick={close}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
                <path d="m4 4 8 8m0-8-8 8" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          <p className={styles.text}>Find answers about kits, sample collection, reports and orders, or get in touch with our team.</p>
          {WHATSAPP ? (
            <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" className={`btn btn-primary ${styles.cta}`}>Chat on WhatsApp</a>
          ) : null}
          <Link href="/help" className={`btn ${WHATSAPP ? 'btn-secondary' : 'btn-primary'} ${styles.cta}`}>FAQs &amp; Support</Link>
        </div>
      ) : null}
      <button ref={button} type="button" className={styles.launcher} aria-label="Chat with us" title="Chat with us"
        aria-expanded={open} aria-controls={open ? `${id}-panel` : undefined} onClick={() => (open ? close() : setOpen(true))}>
        <span className={styles.mark} aria-hidden="true">
          {LAYERS.map((layer) => (
            <svg key={layer} className={styles[layer]} width="30" height="30" viewBox="0 0 100 100" focusable="false"
              dangerouslySetInnerHTML={{ __html: `<g fill="currentColor">${brandIcons.master[layer]}</g>` }} />
          ))}
        </span>
      </button>
    </div>
  );
}
