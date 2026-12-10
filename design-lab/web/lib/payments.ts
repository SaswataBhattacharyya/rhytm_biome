'use client';

/**
 * Payment step for checkout.
 *
 * `test` (default): an in-page test payment sheet. No gateway is contacted
 * and no card or UPI details are collected.
 *
 * `razorpay`: Razorpay Standard Checkout, which opens over this page with
 * UPI, cards, netbanking, wallets, EMI and (where Razorpay enables it)
 * Apple Pay. Enabled when both are set:
 *   NEXT_PUBLIC_RAZORPAY_KEY_ID      public key id (rzp_test_… for test mode)
 *   NEXT_PUBLIC_RB_PAYMENTS_ORDER_URL backend endpoint that creates the
 *                                     Razorpay order from the server-side
 *                                     quote and returns { razorpay_order_id }
 * The amount always comes from the server. The secret key, the signature
 * check and the payment webhook stay on the backend, never in this app.
 */

export type PayResult =
  | { status: 'paid'; reference: string }
  | { status: 'cancelled' }
  | { status: 'failed'; message: string };

export const PAYMENT_MODE: 'test' | 'razorpay' =
  process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID && process.env.NEXT_PUBLIC_RB_PAYMENTS_ORDER_URL ? 'razorpay' : 'test';

const SCRIPT = 'https://checkout.razorpay.com/v1/checkout.js';

type RazorpayCtor = new (options: Record<string, unknown>) => { open(): void; on(event: string, cb: (r: { error?: { description?: string } }) => void): void };

function loadScript(): Promise<RazorpayCtor> {
  const w = window as unknown as { Razorpay?: RazorpayCtor };
  if (w.Razorpay) return Promise.resolve(w.Razorpay);
  return new Promise((resolve, reject) => {
    const tag = document.createElement('script');
    tag.src = SCRIPT;
    tag.async = true;
    tag.onload = () => (w.Razorpay ? resolve(w.Razorpay) : reject(new Error('Payments didn’t load.')));
    tag.onerror = () => reject(new Error('Payments couldn’t load. Check your connection and try again.'));
    document.head.appendChild(tag);
  });
}

export async function payWithRazorpay(input: {
  quoteId: string;
  token: string | null;
  prefill: { name?: string; email?: string; contact?: string };
}): Promise<PayResult> {
  const Razorpay = await loadScript();
  const res = await fetch(process.env.NEXT_PUBLIC_RB_PAYMENTS_ORDER_URL!, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(input.token ? { authorization: `Bearer ${input.token}` } : {}) },
    body: JSON.stringify({ quote_id: input.quoteId }),
  });
  if (!res.ok) return { status: 'failed', message: 'We couldn’t start the payment. Nothing was charged.' };
  const { razorpay_order_id: orderId } = (await res.json()) as { razorpay_order_id: string };
  return new Promise<PayResult>((resolve) => {
    const rzp = new Razorpay({
      key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
      order_id: orderId,
      name: 'Rhythm Biome',
      description: 'Your order',
      prefill: input.prefill,
      theme: { color: '#0f3d3e' },
      handler: (r: { razorpay_payment_id: string }) => resolve({ status: 'paid', reference: r.razorpay_payment_id }),
      modal: { ondismiss: () => resolve({ status: 'cancelled' }), confirm_close: true },
    });
    rzp.on('payment.failed', (r) => resolve({ status: 'failed', message: r.error?.description ?? 'The payment didn’t go through. Nothing was charged.' }));
    rzp.open();
  });
}
