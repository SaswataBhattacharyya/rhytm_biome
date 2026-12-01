import { router, type Href } from 'expo-router';

export const coldBackDestinations: Readonly<Partial<Record<string, Href>>> = {
  '(tabs)/explore': '/',
  '(tabs)/log': '/',
  '(tabs)/reports': '/',
  '(tabs)/progress': '/',
  settings: '/',
  account: '/',
  'account-tests': '/account',
  'account-test-preview': '/account-tests',
  cart: { pathname: '/explore', params: { section: 'tests' } },
  checkout: '/cart',
  'sign-in': '/',
  'log-specimen': '/log',
  'catalog/test/[id]': { pathname: '/explore', params: { section: 'tests' } },
  'catalog/product/[slug]': { pathname: '/explore', params: { section: 'products' } },
  'reports/[id]': '/reports',
  orders: '/settings',
  'orders/index': '/settings',
  'orders/[id]': '/orders',
  '+not-found': '/',
};

export function backOrReplace(fallback: Href) {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}
