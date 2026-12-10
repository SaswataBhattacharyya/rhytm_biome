import { router, type Href } from 'expo-router';

/**
 * Where Android Back (and the header back control) go when a screen was opened
 * by a direct link with no history. Relay 31: Account-owned screens return to
 * the Account tab; storefront screens to Marketplace; everything else to Our
 * Solutions.
 */
export const coldBackDestinations: Readonly<Partial<Record<string, Href>>> = {
  '(tabs)/solutions': '/',
  '(tabs)/marketplace': '/',
  // kit-finder handles its own Back (steps back one question; cold link → Home).
  '(tabs)/log': '/',
  '(tabs)/account': '/',
  settings: '/account',
  profile: '/account',
  'account-tests': '/account',
  'account-test-preview': '/account-tests',
  cart: '/marketplace',
  checkout: '/cart',
  'sign-in': '/',
  'log-specimen': '/log',
  'catalog/test/[id]': { pathname: '/marketplace', params: { filter: 'kits' } },
  'catalog/product/[slug]': { pathname: '/marketplace', params: { filter: 'products' } },
  'reports/index': '/account',
  'reports/[id]': '/reports',
  progress: '/account',
  'care/[id]': '/account',
  'help/[topic]': '/',
  orders: '/account',
  'orders/index': '/account',
  'orders/[id]': '/orders',
  '+not-found': '/',
};

export function backOrReplace(fallback: Href) {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}
