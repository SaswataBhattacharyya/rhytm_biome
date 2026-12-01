import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { components } from '@rb/api-client';
import { openGatewayCredentials, sealGatewayCredentials } from '../src/gateway-credentials.js';
import { getOrCreatePaymentLink } from '../src/sandbox-payment.js';

const order: components['schemas']['Order'] = {
  id: 'ecd5f73d-e5de-4338-864b-b94dc31522e3', order_number: 'SB-TEST',
  created_at: '2026-11-23T00:00:00.000Z', total_paise: 249900, currency: 'INR',
  payment_state: 'pending', fulfillment_state: 'sandbox_only', revision: 1, items: [],
};
const keys = { key_id: 'rzp_test_example', key_secret: 'sample-secret' };
const link = {
  reference_id: order.id, amount: order.total_paise, currency: 'INR', amount_paid: 0,
  status: 'created', short_url: 'https://rzp.io/i/test',
};

test('a lost hosted-link response recovers the existing provider reference', async ({ mock }) => {
  let stored = false;
  const provider = mock.method(globalThis, 'fetch', async (url: string, request?: RequestInit) => {
    const address = new URL(url);
    assert.equal(address.origin, 'https://api.razorpay.com');
    assert.equal(address.pathname, '/v1/payment_links/');
    assert.equal(request?.redirect, 'error');
    if (request?.method === 'POST') {
      const body = JSON.parse(String(request.body));
      assert.equal(body.reference_id, order.id);
      assert.equal(body.amount, order.total_paise);
      assert.equal(body.accept_partial, false);
      assert.equal(body.customer, undefined);
      assert.deepEqual(body.notify, { sms: false, email: false });
      stored = true;
      throw new Error('Response lost after creation');
    }
    assert.equal(address.searchParams.get('reference_id'), order.id);
    return Response.json({ payment_links: stored ? [link] : [] });
  });

  assert.deepEqual(await getOrCreatePaymentLink(order, keys), link);
  assert.deepEqual(await getOrCreatePaymentLink(order, keys), link);
  assert.equal(provider.mock.calls.filter(call => call.arguments[1]?.method === 'POST').length, 1);
});

test('only an exact confirmation for this order can mark a test payment paid', async ({ mock }) => {
  const paid = { ...link, status: 'paid', amount_paid: order.total_paise };
  let providerLink = paid;
  mock.method(globalThis, 'fetch', async () => Response.json({ payment_links: [providerLink] }));
  assert.equal((await getOrCreatePaymentLink(order, keys)).status, 'paid');
  for (const mismatch of [
    { reference_id: 'different-order' }, { amount: 1 }, { amount_paid: 1 }, { currency: 'USD' },
    { short_url: 'https://rzp.io.evil.example/' }, { short_url: 'http://rzp.io/' },
  ]) {
    providerLink = { ...paid, ...mismatch };
    await assert.rejects(getOrCreatePaymentLink(order, keys), { status: 503 });
  }
});

test('gateway ciphertext opens only with the configured deployment key', () => {
  const previous = process.env.RB_GATEWAY_ENCRYPTION_KEY;
  try {
    process.env.RB_GATEWAY_ENCRYPTION_KEY = '11'.repeat(32);
    const sealed = sealGatewayCredentials(keys);
    assert.ok(!sealed.includes(keys.key_secret));
    assert.notEqual(sealed, sealGatewayCredentials(keys));
    assert.deepEqual(openGatewayCredentials(sealed), keys);
    process.env.RB_GATEWAY_ENCRYPTION_KEY = '22'.repeat(32);
    assert.throws(() => openGatewayCredentials(sealed), { status: 503 });
  } finally {
    if (previous === undefined) delete process.env.RB_GATEWAY_ENCRYPTION_KEY;
    else process.env.RB_GATEWAY_ENCRYPTION_KEY = previous;
  }
});
