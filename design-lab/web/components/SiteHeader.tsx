'use client';

/**
 * Integrated scroll-aware header (NAV-01, brief 29 "Navbar state contract").
 *  - top (≤24px): blends with the hero, no bar/border/shadow
 *  - scrolling down past the top: slides out (transform only, no layout change)
 *  - scrolling up away from the top: returns fixed, compact, opaque
 *  - direction must accumulate ~12px before switching (no flicker)
 *  - stays visible while focus is inside, a menu is open, or after anchor jumps
 *
 * Relay 12 (plan 35 "Public navbar"): the bar shows only the logo, Tests,
 * Products, Book a kit, Sign in (an Account avatar with initials once signed
 * in) and Menu. Below 640 px Tests · Products · Book a kit move to a compact
 * second row so the logo keeps its minimum size. Cart, Display settings and
 * the grouped destinations live in Menu; the Menu button carries the cart
 * count.
 */
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type FocusEvent } from 'react';
import { MENU_GROUP_LABEL, accountInitials, cartCount, menuDestinations, type MenuGroup } from '@rb-lab/shared';
import { useCart } from './cart/CartProvider';
import { useDailySession } from './DailySession';
import { DisplaySettings } from './DisplaySettings';
import { Logo } from './Logo';
import { useTrustVisibility } from './trust/useTrust';

const TOP_ZONE = 24;
const DIRECTION_THRESHOLD = 12;

/** The two catalogue links kept in the bar at every width. */
export const NAV_LINKS = [
  { href: '/tests', label: 'Tests' },
  { href: '/products', label: 'Products' },
];

type Mode = 'top' | 'hidden' | 'shown';

export function SiteHeader() {
  const daily = useDailySession();
  const signedIn = daily?.state.status === 'signedIn';
  const initials = accountInitials(daily?.state.email);
  const cart = useCart();
  const trust = useTrustVisibility();
  const expertsOn = trust.visible('experts.directory');
  const count = signedIn ? cartCount(cart.state?.cart ?? null) : 0;
  const cartLabel = count ? `Cart, ${count} ${count === 1 ? 'item' : 'items'}` : 'Cart';
  const menuGroups: MenuGroup[] = ['shop', 'learn', 'account'];
  const [mode, setMode] = useState<Mode>('top');
  const [instant, setInstant] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [displayOpen, setDisplayOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const displayButtonRef = useRef<HTMLButtonElement>(null);
  const lock = useRef({ focus: false, anchorUntil: 0 });
  const menuOpenRef = useRef(false);
  menuOpenRef.current = menuOpen || displayOpen;

  useEffect(() => {
    let lastY = window.scrollY;
    let acc = 0;
    let ticking = false;
    const evaluate = () => {
      ticking = false;
      const y = window.scrollY;
      const delta = y - lastY;
      lastY = y;
      if (y <= TOP_ZONE) {
        acc = 0;
        setMode('top');
        return;
      }
      if ((delta > 0 && acc < 0) || (delta < 0 && acc > 0)) acc = 0;
      acc += delta;
      const locked = lock.current.focus || menuOpenRef.current || performance.now() < lock.current.anchorUntil;
      if (acc > DIRECTION_THRESHOLD && !locked) {
        setInstant(false);
        setMode('hidden');
        acc = 0;
      } else if (acc < -DIRECTION_THRESHOLD) {
        setInstant(false);
        setMode('shown');
        acc = 0;
      } else {
        setMode((m) => (m === 'top' ? (locked ? 'shown' : 'hidden') : m));
      }
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(evaluate);
      }
    };
    const onHash = () => {
      lock.current.anchorUntil = performance.now() + 700;
      setMode((m) => (m === 'top' ? m : 'shown'));
    };
    evaluate();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('hashchange', onHash);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('hashchange', onHash);
    };
  }, []);

  // Keyboard focus entering a hidden header reveals it immediately.
  const onFocusCapture = useCallback(() => {
    lock.current.focus = true;
    setInstant(true);
    setMode((m) => (m === 'hidden' ? 'shown' : m));
  }, []);
  const onBlurCapture = useCallback((e: FocusEvent) => {
    if (!headerRef.current?.contains(e.relatedTarget as Node | null)) lock.current.focus = false;
  }, []);

  // Escape closes whichever panel is open and restores focus.
  useEffect(() => {
    if (!menuOpen && !displayOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (menuOpen) {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      } else if (displayOpen) {
        setDisplayOpen(false);
        displayButtonRef.current?.focus();
      }
    };
    const onPointer = (e: PointerEvent) => {
      if (!headerRef.current?.contains(e.target as Node)) {
        setMenuOpen(false);
        setDisplayOpen(false);
      }
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [menuOpen, displayOpen]);

  const closeAll = () => {
    setMenuOpen(false);
    setDisplayOpen(false);
    lock.current.anchorUntil = performance.now() + 700;
  };

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header
        ref={headerRef}
        className="site-header"
        data-mode={mode}
        data-instant={instant ? 'true' : undefined}
        onFocusCapture={onFocusCapture}
        onBlurCapture={onBlurCapture}
      >
        <div className="header-inner">
          <Link href="/" className="header-logo" aria-label="Rhythm Biome home" onClick={closeAll}>
            <Logo />
          </Link>
          <nav aria-label="Main" className="header-nav">
            <ul>
              {NAV_LINKS.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} onClick={closeAll}>
                    {l.label}
                  </Link>
                </li>
              ))}
              {/* Narrow widths only: Book a kit joins the compact second row. */}
              <li className="nav-book">
                <Link href="/tests" className="btn btn-primary btn-small" onClick={closeAll}>
                  Book a kit
                </Link>
              </li>
            </ul>
          </nav>
          <div className="header-actions">
            <Link href="/tests" className="btn btn-primary header-cta" onClick={closeAll}>
              Book a kit
            </Link>
            {signedIn ? (
              <Link href="/account" className="header-account" aria-label="Account" title="Account" onClick={closeAll}>
                <span className="account-avatar" aria-hidden="true">
                  {initials}
                </span>
                <span className="header-account-label" aria-hidden="true">
                  Account
                </span>
              </Link>
            ) : (
              <Link href="/sign-in" className="header-signin" onClick={closeAll}>
                Sign in
              </Link>
            )}
            <button
              ref={menuButtonRef}
              type="button"
              className="btn btn-quiet header-menu-button"
              aria-expanded={menuOpen}
              aria-controls="site-menu"
              aria-label={count ? `Menu, ${cartLabel.toLowerCase()}` : undefined}
              onClick={() => {
                setMenuOpen((v) => !v);
                setDisplayOpen(false);
              }}
            >
              <span className="menu-icon" aria-hidden="true" data-open={menuOpen ? 'true' : undefined}>
                <span />
                <span />
              </span>
              Menu
              {count ? (
                <span className="header-cart-count" aria-hidden="true">
                  {count}
                </span>
              ) : null}
            </button>
          </div>
        </div>
        {menuOpen ? (
          <div id="site-menu" className="site-menu">
            <nav aria-label="Menu" className="menu-groups">
              {menuGroups.map((g) => {
                const items = menuDestinations(g, { signedIn, ordersAvailable: !!cart.ordersBackend });
                return (
                  <div key={g} className="menu-group">
                    <h2 className="menu-group-title" id={`menu-${g}`}>
                      {MENU_GROUP_LABEL[g]}
                    </h2>
                    <ul aria-labelledby={`menu-${g}`}>
                      {items.map((d) => (
                        <li key={d.key} className={d.key === 'menu.book' ? 'menu-cta' : undefined}>
                          <Link href={d.href} onClick={closeAll}>
                            {d.label}
                          </Link>
                        </li>
                      ))}
                      {g === 'shop' && cart.backend ? (
                        <li>
                          <Link href="/cart" onClick={closeAll} aria-label={cartLabel}>
                            Cart{count ? ` (${count})` : ''}
                          </Link>
                        </li>
                      ) : null}
                      {g === 'learn' && expertsOn ? (
                        <li>
                          <Link href={trust.withReview('/experts')} onClick={closeAll}>
                            Experts
                          </Link>
                        </li>
                      ) : null}
                      {g === 'account' && !signedIn ? (
                        <li>
                          <Link href="/sign-in" onClick={closeAll}>
                            Sign in
                          </Link>
                        </li>
                      ) : null}
                    </ul>
                  </div>
                );
              })}
            </nav>
            <section className="menu-group menu-display" aria-labelledby="menu-display">
              <h2 className="menu-group-title" id="menu-display">
                Display
              </h2>
              <DisplaySettings />
            </section>
          </div>
        ) : null}
      </header>
    </>
  );
}
