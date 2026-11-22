/**
 * Storefront navigation and footer configuration (Relay 12, plans 35/36).
 *
 * Checked-in defaults until Codex connects the Admin Hub section registry.
 * Keys are stable and independent of visible labels. A destination appears
 * only when it is published here; a hidden one leaves no link, heading or
 * spacing. External links render only when a valid https destination on the
 * expected host is supplied AND the slot is switched on. The footer map is
 * hidden by default and never initialises a map provider in this preview.
 */

// ------------------------------------------------------------------ menu

export type MenuGroup = 'shop' | 'learn' | 'account';

export interface MenuDestination {
  key: string;
  label: string;
  href: string;
  group: MenuGroup;
  /** Published destinations only. Unpublished entries are kept for the registry, not rendered. */
  published: boolean;
  /** Needs a signed-in session (shown only when signed in). */
  signedIn?: boolean;
}

/**
 * Menu registry. About us, Science, Blog and Help & FAQs are registered but
 * unpublished: no destination exists yet. Help shares the existing FAQ until
 * a Help page ships, so it isn't listed twice. Experts follows the
 * `experts.directory` capability and is added by the renderer when enabled.
 */
export const MENU_DESTINATIONS: readonly MenuDestination[] = [
  { key: 'menu.tests', label: 'Tests', href: '/tests', group: 'shop', published: true },
  { key: 'menu.products', label: 'Products', href: '/products', group: 'shop', published: true },
  { key: 'menu.book', label: 'Book a kit', href: '/tests', group: 'shop', published: true },
  { key: 'menu.how', label: 'How it works', href: '/#how-it-works', group: 'learn', published: true },
  { key: 'menu.science_faq', label: 'Science & FAQ', href: '/#faq', group: 'learn', published: true },
  { key: 'menu.about', label: 'About us', href: '/about', group: 'learn', published: false },
  { key: 'menu.science', label: 'Science', href: '/science', group: 'learn', published: false },
  { key: 'menu.blog', label: 'Blog', href: '/blog', group: 'learn', published: false },
  { key: 'menu.help', label: 'Help & FAQs', href: '/help', group: 'learn', published: false },
  { key: 'menu.dashboard', label: 'Dashboard', href: '/account', group: 'account', published: true, signedIn: true },
  { key: 'menu.orders', label: 'Your orders', href: '/orders', group: 'account', published: true, signedIn: true },
  { key: 'menu.progress', label: 'Progress', href: '/account/progress', group: 'account', published: true, signedIn: true },
  { key: 'menu.log', label: 'Daily log', href: '/account/log', group: 'account', published: true, signedIn: true },
];

export const MENU_GROUP_LABEL: Record<MenuGroup, string> = { shop: 'Shop', learn: 'Learn', account: 'Your account' };

export function menuDestinations(group: MenuGroup, opts: { signedIn: boolean; ordersAvailable: boolean }): MenuDestination[] {
  return MENU_DESTINATIONS.filter(
    (d) => d.group === group && d.published && (!d.signedIn || opts.signedIn) && (d.key !== 'menu.orders' || opts.ordersAvailable),
  );
}

// ------------------------------------------------------------------ footer

export const SOCIAL_KINDS = ['instagram', 'facebook', 'linkedin', 'whatsapp'] as const;
export type SocialKind = (typeof SOCIAL_KINDS)[number];

export const SOCIAL_LABEL: Record<SocialKind, string> = {
  instagram: 'Instagram',
  facebook: 'Facebook',
  linkedin: 'LinkedIn',
  whatsapp: 'WhatsApp',
};

/** Hosts a published destination must use for each slot. */
const SOCIAL_HOSTS: Record<SocialKind, readonly string[]> = {
  instagram: ['instagram.com', 'www.instagram.com'],
  facebook: ['facebook.com', 'www.facebook.com'],
  linkedin: ['linkedin.com', 'www.linkedin.com'],
  whatsapp: ['wa.me', 'api.whatsapp.com'],
};

export interface SocialSlot {
  /** Section key, e.g. footer.instagram. */
  key: string;
  visible: boolean;
  url: string | null;
}

export interface FooterConfig {
  rateUs: { key: 'footer.rate_us'; visible: boolean; href: string };
  social: Record<SocialKind, SocialSlot>;
  map: { key: 'footer.location_map'; visible: boolean; embedUrl: string | null; label: string | null };
}

/** Checked-in defaults: Rate us on; every social slot empty and off; map hidden. */
export const FOOTER_CONFIG: FooterConfig = {
  rateUs: { key: 'footer.rate_us', visible: true, href: '/rate-us' },
  social: {
    instagram: { key: 'footer.instagram', visible: false, url: null },
    facebook: { key: 'footer.facebook', visible: false, url: null },
    linkedin: { key: 'footer.linkedin', visible: false, url: null },
    whatsapp: { key: 'footer.whatsapp', visible: false, url: null },
  },
  map: { key: 'footer.location_map', visible: false, embedUrl: null, label: null },
};

/**
 * A usable social destination: https, the slot's own host, no credentials,
 * and for WhatsApp no prefilled text (a generic greeting is added only after
 * the owner approves one, and never order, test or health details).
 */
export function validSocialUrl(kind: SocialKind, raw: string | null | undefined): string | null {
  if (!raw) return null;
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' || u.username || u.password) return null;
  if (!SOCIAL_HOSTS[kind].includes(u.hostname.toLowerCase())) return null;
  if (u.pathname === '/' || u.pathname === '') return null; // a bare site root is not a business destination
  if (kind === 'whatsapp' && u.searchParams.has('text')) return null;
  return u.toString();
}

export function visibleSocialLinks(cfg: FooterConfig = FOOTER_CONFIG): { kind: SocialKind; label: string; url: string }[] {
  return SOCIAL_KINDS.flatMap((kind) => {
    const slot = cfg.social[kind];
    const url = slot.visible ? validSocialUrl(kind, slot.url) : null;
    return url ? [{ kind, label: SOCIAL_LABEL[kind], url }] : [];
  });
}

/**
 * The map renders only when switched on with an approved embed on an
 * allowed provider host. Hidden (the default) means nothing mounts and no
 * provider is contacted.
 */
export function footerMap(cfg: FooterConfig = FOOTER_CONFIG): { embedUrl: string; label: string } | null {
  const m = cfg.map;
  if (!m.visible || !m.embedUrl || !m.label) return null;
  try {
    const u = new URL(m.embedUrl);
    if (u.protocol !== 'https:' || !['www.google.com', 'maps.google.com', 'www.openstreetmap.org'].includes(u.hostname)) return null;
    return { embedUrl: u.toString(), label: m.label };
  } catch {
    return null;
  }
}

// ------------------------------------------------------------------ account control

/** Initials for the signed-in Account control: from the email's local part ("ada.fixture@…" → "AF", "ben@…" → "B"). */
export function accountInitials(email: string | null | undefined): string {
  const local = (email ?? '').split('@')[0] ?? '';
  const parts = local.split(/[._+-]+/).filter((p) => /[a-z0-9]/i.test(p));
  const letters = parts.slice(0, 2).map((p) => (p.match(/[a-z0-9]/i)?.[0] ?? '').toUpperCase());
  return letters.join('') || '?';
}
