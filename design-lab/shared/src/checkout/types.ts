import type { components } from '../../../../packages/api-client/src/schema';

/** Generated contract types (OpenAPI `Quote`, `Allocation`, `Serviceability`, `QuoteInput`). */
export type Quote = components['schemas']['Quote'];
export type Allocation = components['schemas']['Allocation'];
export type Serviceability = components['schemas']['Serviceability'];
export type QuoteInput = components['schemas']['QuoteInput'];

export type Address = components['schemas']['Address'];
export type AddressInput = components['schemas']['AddressInput'];

export const ADDRESS_FIELDS = [
  { name: 'label', label: 'Save as (Home, Work…)', max: 40 },
  { name: 'recipient_name', label: 'Full name', max: 100 },
  { name: 'phone', label: 'Mobile number', max: 24 },
  { name: 'line1', label: 'House / flat, building, street', max: 160 },
  { name: 'line2', label: 'Area / locality (optional)', max: 160 },
  { name: 'landmark', label: 'Landmark (optional)', max: 120 },
  { name: 'city', label: 'City', max: 80 },
  { name: 'state', label: 'State', max: 80 },
  { name: 'postal_code', label: 'PIN code', max: 6 },
] as const;

export const EMPTY_ADDRESS: AddressInput = {
  label: '', recipient_name: '', phone: '', line1: '', city: '', state: '', postal_code: '', country: 'IN',
};

/** Built-in fictional address for previews and existing sandbox users. */
export const SAMPLE_DELIVERY_ADDRESS = {
  id: 'd0000000-0000-4000-8000-000000000001',
  label: 'Sample delivery address',
  postal_code: '560001',
} as const;

/** Indian PIN: six digits, first digit 1–9 (matches the API's validation). */
export const isValidPin = (v: string) => /^[1-9][0-9]{5}$/.test(v);

export const quoteExpiresInMs = (q: Pick<Quote, 'expires_at'>, now = Date.now()) => Date.parse(q.expires_at) - now;
