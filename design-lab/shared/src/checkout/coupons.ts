/**
 * Discount codes. Admins set them in Admin Hub → Coupons; checkout sends the
 * code with the price request (QuoteInput.coupon_codes) and the server replies
 * with the discount and a message (Quote.discount_paise, coupon_messages).
 *
 * In the preview (fixture) build the codes live in the browser: the web Admin
 * Hub registers its list with `configureCouponSource`. The connected API will
 * own the real list and the usage counts.
 */
export type CouponKind = 'percent' | 'flat';

export interface Coupon {
  code: string;
  kind: CouponKind;
  /** Percent (1–100) or flat amount in paise. */
  value: number;
  /** Largest discount for a percent code, in paise (0 = no cap). */
  maxDiscountPaise: number;
  minOrderPaise: number;
  /** ISO date (YYYY-MM-DD), inclusive; empty = no expiry. */
  expiresOn: string;
  /** 0 = unlimited. */
  maxUses: number;
  uses: number;
  active: boolean;
  note: string;
}

export const SAMPLE_COUPONS: readonly Coupon[] = [
  { code: 'WELCOME10', kind: 'percent', value: 10, maxDiscountPaise: 50_000, minOrderPaise: 0, expiresOn: '', maxUses: 0, uses: 0, active: true, note: 'Sample: 10% off the first order, up to ₹500' },
  { code: 'FLAT200', kind: 'flat', value: 20_000, maxDiscountPaise: 0, minOrderPaise: 150_000, expiresOn: '', maxUses: 100, uses: 0, active: true, note: 'Sample: ₹200 off orders over ₹1,500' },
];

export const normaliseCode = (raw: string) => raw.trim().toUpperCase().replace(/\s+/g, '');
export const isValidCodeFormat = (code: string) => /^[A-Z0-9_-]{3,24}$/.test(code);

let source: () => readonly Coupon[] = () => SAMPLE_COUPONS;
export function configureCouponSource(next: () => readonly Coupon[]) { source = next; }
export function previewCoupons(): readonly Coupon[] { return source(); }

export type CouponResult = { ok: true; code: string; discountPaise: number; message: string } | { ok: false; code: string; message: string };

const rupees = (paise: number) => `₹${(paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

/** Discount for `code` on an item subtotal (before delivery). Pure: no usage is recorded. */
export function evaluateCoupon(coupons: readonly Coupon[], raw: string, subtotalPaise: number, today = new Date().toISOString().slice(0, 10)): CouponResult {
  const code = normaliseCode(raw);
  const c = coupons.find((x) => normaliseCode(x.code) === code);
  if (!c || !c.active) return { ok: false, code, message: `${code} isn’t a valid code.` };
  if (c.expiresOn && today > c.expiresOn) return { ok: false, code, message: `${code} has expired.` };
  if (c.maxUses && c.uses >= c.maxUses) return { ok: false, code, message: `${code} has been fully used.` };
  if (subtotalPaise < c.minOrderPaise) return { ok: false, code, message: `${code} needs an order of at least ${rupees(c.minOrderPaise)}.` };
  let off = c.kind === 'percent' ? Math.round((subtotalPaise * c.value) / 100) : c.value;
  if (c.kind === 'percent' && c.maxDiscountPaise) off = Math.min(off, c.maxDiscountPaise);
  off = Math.min(Math.round(off / 100) * 100, subtotalPaise); // whole rupees
  return { ok: true, code, discountPaise: off, message: `${code} applied: you save ${rupees(off)}.` };
}
