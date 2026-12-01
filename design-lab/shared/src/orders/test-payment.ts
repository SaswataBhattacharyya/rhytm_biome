import { DailyError } from '../daily/backend';
import { createApiCaller } from '../daily/http';
import type { SessionManager } from '../daily/session';

type PaymentStatus = 'disabled' | 'configuration_changed' | 'pending' | 'created' | 'paid' | 'partially_paid' | 'expired' | 'cancelled';
export type TestPayment = { status: PaymentStatus; url: string | null };

export const testPaymentMessage: Record<PaymentStatus, string> = {
  disabled: 'Payment pending',
  configuration_changed: 'Payment settings changed. Use a new sandbox order to test payment.',
  pending: 'Ready to open a Razorpay test payment.',
  created: 'After using the hosted test page, return here and check payment.',
  paid: 'Razorpay confirmed the test payment.',
  partially_paid: 'Razorpay has yet to confirm the full test amount.',
  expired: 'The time to pay for this sandbox order expired. Place a new order to try again.',
  cancelled: 'The test link was cancelled. Place a new sandbox order to try again.',
};

export function canPrepareTestPayment(payment?: TestPayment) {
  return payment && ['pending', 'created', 'partially_paid'].includes(payment.status);
}

export function readTestPayment(
  manager: Pick<SessionManager, 'authorized'>, apiBase: string, id: string, method: 'GET' | 'POST',
) {
  const api = createApiCaller({ apiBase, timeoutMs: 22_000 });
  return manager.authorized(async token => {
    const response = await api.send(`${api.base}/v1/orders/${encodeURIComponent(id)}/test-payment`, {
      method,
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    });
    const result = await response.json().catch(() => null);
    if (response.status === 401) throw new DailyError('unauthorized', 'Sign in to check this order.', 401);
    if (!response.ok || !result?.data || !Object.prototype.hasOwnProperty.call(testPaymentMessage, result.data.status)) {
      const message = result?.error?.message || 'Could not check the test payment. Try again.';
      const reference = result?.error?.request_id;
      throw new Error(reference ? `${message} Reference ${reference}.` : message);
    }
    const { status, url } = result.data as TestPayment;
    return { status, url: typeof url === 'string' && /^https:\/\/rzp\.(?:io|in)\//.test(url) ? url : null };
  });
}
