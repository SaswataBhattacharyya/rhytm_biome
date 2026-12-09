/**
 * Relay 31 · connected local care pilot. Needs two connections to a disposable
 * migrated database: RB_TEST_DATABASE_URL (restricted API role) and
 * RB_TEST_ADMIN_DATABASE_URL (local operator connection used only to seed the
 * synthetic catalogue, the test gateway keys and the staff grants).
 * Razorpay is mocked at fetch; this is not a provider sandbox run.
 */
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { SignJWT, createLocalJWKSet, exportJWK, generateKeyPair } from 'jose';
import { Pool } from 'pg';
import { createApp, sessionVerifier } from '../src/app.js';
import { sealGatewayCredentials } from '../src/gateway-credentials.js';

const kitId = 'a0000000-0000-4000-8000-000000000001';
const productSku = 'b0000000-0000-4000-8000-000000000002';
const pilotAddress = 'd0000000-0000-4000-8000-000000000001';

test('a paid kit and a standalone product reach dispatch; the kit reaches a reviewed report', async ({ mock }) => {
  const databaseUrl = process.env.RB_TEST_DATABASE_URL;
  const adminUrl = process.env.RB_TEST_ADMIN_DATABASE_URL;
  assert(databaseUrl && adminUrl, 'RB_TEST_DATABASE_URL and RB_TEST_ADMIN_DATABASE_URL must point at a disposable migrated database.');

  const issuer = new URL('http://127.0.0.1:54321/auth/v1');
  const { publicKey, privateKey } = await generateKeyPair('ES256');
  const verify = sessionVerifier(issuer, createLocalJWKSet({ keys: [await exportJWK(publicKey)] }));
  const sign = (sub: string) => new SignJWT({ role: 'authenticated' }).setProtectedHeader({ alg: 'ES256' }).setSubject(sub)
    .setIssuer(issuer.href).setAudience('authenticated').setExpirationTime('10m').sign(privateKey);
  const [customer, other, packer, reviewer] = [randomUUID(), randomUUID(), randomUUID(), randomUUID()];
  const [tokenA, tokenB, tokenOps, tokenReview] = await Promise.all([customer, other, packer, reviewer].map(sign));

  process.env.RB_GATEWAY_ENCRYPTION_KEY = randomBytes(32).toString('hex');
  process.env.RB_RAZORPAY_TEST_ENABLED = '1';
  const admin = new Pool({ connectionString: adminUrl });
  const { tests, products } = JSON.parse(await readFile(new URL('../../../../design-lab/shared/src/catalog-fixture.json', import.meta.url), 'utf8'));
  for (const [kind, entries, key] of [['test', tests, 'id'], ['product', products, 'slug']] as const) {
    for (const entry of entries) {
      await admin.query(
        `insert into rb_private.catalogue_entries (kind, lookup_key, document, published) values ($1, $2, $3, true)
         on conflict (kind, lookup_key) do nothing`, [kind, entry[key], entry],
      );
    }
  }
  await admin.query('update rb_private.gateway_settings set revision = revision + 1, sealed_credentials = $1, updated_at = now()',
    [sealGatewayCredentials({ key_id: 'rzp_test_synthetic', key_secret: 'synthetic-secret' })]);
  await admin.query('insert into rb_private.care_operators (user_id, can_release) values ($1, false), ($2, true)', [packer, reviewer]);

  // Razorpay test mode is mocked: the hosted link for the exact order and amount reports paid.
  const created = new Map<string, number>();
  const paidOrders = new Set<string>();
  const link = (reference: string) => {
    const amount = created.get(reference)!;
    const paid = paidOrders.has(reference);
    return { reference_id: reference, amount, currency: 'INR', amount_paid: paid ? amount : 0, status: paid ? 'paid' : 'created', short_url: 'https://rzp.io/i/synthetic' };
  };
  mock.method(globalThis, 'fetch', async (url: string, init?: RequestInit) => {
    const address = new URL(url);
    assert.equal(address.origin, 'https://api.razorpay.com');
    if (init?.method === 'POST') {
      const body = JSON.parse(String(init.body));
      created.set(body.reference_id, body.amount);
      return Response.json(link(body.reference_id));
    }
    const reference = address.searchParams.get('reference_id')!;
    return Response.json({ payment_links: created.has(reference) ? [link(reference)] : [] });
  });

  const pool = new Pool({ connectionString: databaseUrl });
  const app = await createApp(pool, verify);
  await app.init();
  const request = async (method: 'GET' | 'PUT' | 'POST', url: string, token?: string, payload?: object, key?: string) => {
    const result = await app.inject({
      method, url, payload,
      headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...(key ? { 'idempotency-key': `relay31-${key}` } : {}) },
    });
    return { status: result.statusCode, body: result.json() };
  };

  /** Cart → quote → order → test payment, as the web and app checkout do. */
  const buy = async (label: string, item: { kind: 'test' | 'sku'; subject_id: string }) => {
    const cart = (await request('POST', '/v1/carts', tokenA, undefined, `${label}-cart`)).body.data;
    const added = await request('PUT', `/v1/carts/${cart.id}/items/${randomUUID()}`, tokenA,
      { ...item, quantity: 1, base_revision: cart.revision }, `${label}-add`);
    assert.equal(added.status, 200, JSON.stringify(added.body));
    const quote = await request('POST', `/v1/carts/${cart.id}/quote`, tokenA,
      { delivery_address_id: pilotAddress, currency: 'INR', cart_revision: added.body.data.revision }, `${label}-quote`);
    assert.equal(quote.status, 200);
    const orderInput = { quote_id: quote.body.data.id, quote_revision: quote.body.data.revision, payment_method: 'online' };
    // Interrupted sign-in: the first attempt has no session; the retry with the same key places one order.
    assert.equal((await request('POST', '/v1/orders', undefined, orderInput, `${label}-order`)).status, 401);
    const [placed, replay] = await Promise.all([
      request('POST', '/v1/orders', tokenA, orderInput, `${label}-order`),
      request('POST', '/v1/orders', tokenA, orderInput, `${label}-order`),
    ]);
    assert.equal(placed.status, 201);
    assert.deepEqual(replay.body, placed.body);
    return placed.body.data as { id: string; total_paise: number; payment_state: string };
  };

  try {
    const kitOrder = await buy('kit', { kind: 'test', subject_id: kitId });
    const productOrder = await buy('product', { kind: 'sku', subject_id: productSku });

    // Unpaid orders cannot be dispatched; a customer cannot use operations routes.
    assert.equal((await request('POST', `/v1/operations/orders/${kitOrder.id}/dispatch`, tokenOps, { awb: 'SYN0001' }, 'early')).body.error.code, 'PAYMENT_REQUIRED');
    assert.equal((await request('POST', `/v1/operations/orders/${kitOrder.id}/dispatch`, tokenA, { awb: 'SYN0001' }, 'customer-dispatch')).status, 403);

    // Test payment: unpaid first, then the provider confirms the exact amount.
    for (const order of [kitOrder, productOrder]) {
      assert.equal((await request('POST', `/v1/orders/${order.id}/test-payment`, tokenA)).body.data.status, 'created');
      assert.equal((await request('POST', `/v1/orders/${order.id}/test-payment`, tokenB)).status, 404);
      paidOrders.add(order.id);
      assert.equal((await request('POST', `/v1/orders/${order.id}/test-payment`, tokenA)).body.data.status, 'paid');
      assert.equal((await request('POST', `/v1/orders/${order.id}/test-payment`, tokenA)).body.data.status, 'paid');
      assert.equal((await request('GET', `/v1/orders/${order.id}`, tokenA)).body.data.payment_state, 'paid');
      assert.equal((await request('GET', `/v1/orders/${order.id}`, tokenB)).status, 404);
    }
    assert.equal((await request('GET', '/v1/me/bootstrap', tokenA)).body.data.active_orders[0].fulfillment_state, 'preparing');

    // Dispatch: a kit booking with a printed code; the product order ships without a test.
    const [dispatched, dispatchRetry] = await Promise.all([
      request('POST', `/v1/operations/orders/${kitOrder.id}/dispatch`, tokenOps, { awb: 'SYN0001' }, 'dispatch-kit'),
      request('POST', `/v1/operations/orders/${kitOrder.id}/dispatch`, tokenOps, { awb: 'SYN0001' }, 'dispatch-kit'),
    ]);
    assert.equal(dispatched.status, 200);
    assert.deepEqual(dispatchRetry.body, dispatched.body);
    assert.equal((await request('POST', `/v1/operations/orders/${kitOrder.id}/dispatch`, tokenOps, { awb: 'SYN0001' }, 'dispatch-again')).body.error.code, 'ALREADY_DISPATCHED');
    const [kit] = dispatched.body.data.kits;
    assert.equal(dispatched.body.data.kits.length, 1);
    assert.match(kit.kit_code, /^RB-[A-Z2-9]{8}$/);
    const productShip = await request('POST', `/v1/operations/orders/${productOrder.id}/dispatch`, tokenOps, { awb: 'SYN0002' }, 'dispatch-product');
    assert.deepEqual([productShip.body.data.shipments, productShip.body.data.kits], [['product'], []]);

    const shipments = await request('GET', `/v1/orders/${productOrder.id}/shipments`, tokenA);
    assert.deepEqual(shipments.body.data.map((s: { direction: string; status: string }) => [s.direction, s.status]), [['product', 'dispatched']]);
    assert.equal((await request('GET', `/v1/orders/${productOrder.id}/shipments`, tokenB)).status, 404);
    assert.equal((await request('GET', `/v1/orders/${productOrder.id}`, tokenA)).body.data.fulfillment_state, 'dispatched');

    const testUrl = `/v1/me/tests/${kit.id}`;
    let booking = (await request('GET', testUrl, tokenA)).body.data;
    assert.deepEqual([booking.status, booking.domain, booking.participant.label, booking.report], ['dispatched', 'gut', 'You', null]);
    assert.equal((await request('GET', testUrl, tokenB)).status, 404);
    assert.deepEqual((await request('GET', '/v1/me/bootstrap', tokenB)).body.data.active_tests, []);

    for (const order of [kitOrder, productOrder]) {
      assert.equal((await request('POST', `/v1/operations/orders/${order.id}/delivered`, tokenOps, undefined, `delivered-${order.id}`)).status, 200);
    }
    assert.equal((await request('GET', testUrl, tokenA)).body.data.status, 'delivered');

    // Registration: wrong account, wrong code, then the right code (repeat-safe).
    const activation = `${testUrl}/kit-activation`;
    assert.equal((await request('POST', activation, tokenB, { kit_code: kit.kit_code }, 'steal')).status, 404);
    assert.equal((await request('POST', activation, tokenA, { kit_code: 'RB-WRONG000' }, 'typo')).body.error.code, 'KIT_CODE_MISMATCH');
    assert.equal((await request('POST', `${testUrl}/pickups`, tokenA, undefined, 'too-early')).body.error.code, 'KIT_NOT_REGISTERED');
    booking = (await request('POST', activation, tokenA, { kit_code: kit.kit_code.toLowerCase() }, 'register')).body.data;
    assert.equal(booking.status, 'activated');
    assert.equal((await request('POST', activation, tokenA, { kit_code: kit.kit_code }, 'register-again')).body.data.status, 'activated');

    const [sent, sentAgain] = await Promise.all([
      request('POST', `${testUrl}/pickups`, tokenA, undefined, 'sent'),
      request('POST', `${testUrl}/pickups`, tokenA, undefined, 'sent'),
    ]);
    assert.deepEqual(sentAgain.body, sent.body);
    assert.equal(sent.body.data.status, 'sample_sent');

    // Lab status, including an allowed delay and an invalid jump.
    const lab = `/v1/operations/tests/${kit.id}/lab`;
    assert.equal((await request('POST', lab, tokenOps, { status: 'processing' }, 'lab-jump')).body.error.code, 'STATE_CONFLICT');
    assert.equal((await request('POST', lab, tokenOps, { status: 'lab_received' }, 'lab-in')).body.data.status, 'lab_received');
    assert.equal((await request('POST', lab, tokenOps, { status: 'delayed', expected_by: '2026-12-20' }, 'lab-delay')).body.data.expected_by, '2026-12-20');
    assert.equal((await request('POST', lab, tokenOps, { status: 'processing' }, 'lab-processing')).body.data.status, 'processing');

    // A prepared report stays hidden until a second reviewer releases it.
    const prepared = await request('POST', `/v1/operations/tests/${kit.id}/report`, tokenOps, {
      summary: 'Synthetic pilot summary. No real result.', limitations: ['Synthetic pilot record.'], specimen_type: 'stool',
    }, 'prepare');
    const reportId = prepared.body.data.id;
    assert.equal(prepared.body.data.status, 'in_review');
    assert.deepEqual((await request('GET', '/v1/me/reports', tokenA)).body.data, []);
    assert.equal((await request('GET', `/v1/me/reports/${reportId}`, tokenA)).status, 404);
    assert.equal((await request('POST', `/v1/operations/reports/${reportId}/release`, tokenOps, undefined, 'self-release')).status, 403);
    const [released, releaseRetry] = await Promise.all([
      request('POST', `/v1/operations/reports/${reportId}/release`, tokenReview, undefined, 'release'),
      request('POST', `/v1/operations/reports/${reportId}/release`, tokenReview, undefined, 'release'),
    ]);
    assert.deepEqual(releaseRetry.body, released.body);
    assert.equal(released.body.data.status, 'released');

    const ready = (await request('GET', '/v1/me/bootstrap', tokenA)).body.data.active_tests;
    assert.deepEqual(ready.map((t: { status: string; report: { id: string; viewed: boolean } }) => [t.status, t.report.id, t.report.viewed]),
      [['report_ready', reportId, false]]);
    assert.equal((await request('GET', `/v1/me/reports/${reportId}`, tokenB)).status, 404);
    const report = await request('GET', `/v1/me/reports/${reportId}`, tokenA);
    assert.equal(report.status, 200);
    assert.deepEqual([report.body.data.participant, report.body.data.summary.status, report.body.data.limitations], ['You', 'released', ['Synthetic pilot record.']]);
    assert.deepEqual((await request('GET', '/v1/me/bootstrap', tokenA)).body.data.active_tests, []);
    assert.deepEqual((await request('GET', `${testUrl}/timeline`, tokenA)).body.data.map((e: { status: string }) => e.status),
      ['dispatched', 'delivered', 'activated', 'sample_sent', 'lab_received', 'delayed', 'processing', 'report_ready']);

    // Settings shared by web and app: defaults, a saved change, a stale device.
    const settings = (await request('GET', '/v1/me/settings', tokenA)).body.data;
    assert.deepEqual([settings.revision, settings.theme], [1, 'system']);
    const change = { base_revision: 1, theme: 'dark', motion: 'paused', notifications: { ...settings.notifications, check_in_reminders: true } };
    assert.equal((await request('PUT', '/v1/me/settings', tokenA, change, 'settings-1')).body.data.revision, 2);
    assert.equal((await request('PUT', '/v1/me/settings', tokenA, change, 'settings-1')).body.data.revision, 2);
    assert.equal((await request('PUT', '/v1/me/settings', tokenA, change, 'settings-stale')).body.error.code, 'REVISION_CONFLICT');
    assert.equal((await request('GET', '/v1/me/settings', tokenB)).body.data.theme, 'system');
  } finally {
    await app.close();
    await pool.end();
    await admin.end();
  }
});
