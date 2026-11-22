import type { components } from '../../../../packages/api-client/src/schema';

/** Generated contract types (OpenAPI `Quote`, `Allocation`, `Serviceability`, `QuoteInput`). */
export type Quote = components['schemas']['Quote'];
export type Allocation = components['schemas']['Allocation'];
export type Serviceability = components['schemas']['Serviceability'];
export type QuoteInput = components['schemas']['QuoteInput'];

/**
 * The one built-in fictional address the sandbox supports (apps/api README,
 * "Sandbox checkout review"). No address entry or storage in this slice; the
 * UI shows only this label and PIN and calls it fictional.
 */
export const SAMPLE_DELIVERY_ADDRESS = {
  id: 'd0000000-0000-4000-8000-000000000001',
  label: 'Sample delivery address',
  postal_code: '560001',
} as const;

/** Indian PIN: six digits, first digit 1–9 (matches the API's validation). */
export const isValidPin = (v: string) => /^[1-9][0-9]{5}$/.test(v);

export const quoteExpiresInMs = (q: Pick<Quote, 'expires_at'>, now = Date.now()) => Date.parse(q.expires_at) - now;
