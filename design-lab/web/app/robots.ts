import type { MetadataRoute } from 'next';
import { PRIVATE_PATHS, approvedOrigin, indexingAllowed } from '../lib/seo';

/**
 * robots.txt (Relay 15). Synthetic and pilot builds disallow everything.
 * With every production prerequisite met (lib/seo.ts), public pages are
 * allowed, private prefixes stay disallowed and the sitemap is listed.
 * Disallow complements — never replaces — access checks and per-page noindex.
 */
export default function robots(): MetadataRoute.Robots {
  if (!indexingAllowed()) return { rules: { userAgent: '*', disallow: '/' } };
  const origin = approvedOrigin(process.env.RB_PUBLIC_ORIGIN)!;
  return { rules: { userAgent: '*', allow: '/', disallow: PRIVATE_PATHS }, sitemap: `${origin}/sitemap.xml`, host: origin };
}
