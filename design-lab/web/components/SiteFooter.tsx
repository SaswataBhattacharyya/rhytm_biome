import Link from 'next/link';
import { FOOTER_CONFIG, footerMap, visibleSocialLinks } from '@rb-lab/shared';
import { Logo } from './Logo';

/**
 * Site footer (Relay 12, plans 35/36). Rate us (`footer.rate_us`) sits with
 * the footer links. Social slots (`footer.instagram`, `footer.facebook`,
 * `footer.linkedin`, `footer.whatsapp`) render only when a slot is on AND has
 * a valid destination on its own host; none are configured yet, so none
 * render. The map (`footer.location_map`) is hidden by default: nothing is
 * mounted and no map provider is contacted. The logo stays at or above the
 * 140 px minimum width (31 px high ≈ 142 px).
 */
export function SiteFooter() {
  const cfg = FOOTER_CONFIG;
  const social = visibleSocialLinks(cfg);
  const map = footerMap(cfg);
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <Logo height={31} />
        <nav aria-label="Footer">
          <ul>
            <li>
              <Link href="/tests">Tests</Link>
            </li>
            <li>
              <Link href="/products">Products</Link>
            </li>
            <li>
              <Link href="/#faq">Support and FAQ</Link>
            </li>
            <li>
              <Link href="/sign-in">Sign in</Link>
            </li>
            {cfg.rateUs.visible ? (
              <li>
                <Link href={cfg.rateUs.href}>Rate us</Link>
              </li>
            ) : null}
          </ul>
        </nav>
        {social.length ? (
          <ul className="footer-social" aria-label="Rhythm Biome elsewhere">
            {social.map((s) => (
              <li key={s.kind}>
                <a href={s.url} target="_blank" rel="noopener noreferrer">
                  {s.label}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        ) : null}
        {map ? (
          <section className="footer-map" aria-label={map.label}>
            <iframe src={map.embedUrl} title={map.label} loading="lazy" referrerPolicy="no-referrer" />
          </section>
        ) : null}
        <p className="specimen-note">
          Design preview · synthetic content only · sandbox orders take no payment and ship nothing · no real health data.
        </p>
      </div>
    </footer>
  );
}
