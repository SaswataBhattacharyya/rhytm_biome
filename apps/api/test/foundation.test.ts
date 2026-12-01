import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { createDailyClient } from '@rb/api-client';
import { SignJWT, createLocalJWKSet, exportJWK, generateKeyPair } from 'jose';
import { Pool } from 'pg';
import { createApp, sessionVerifier } from '../src/app.js';
import { localDateAt, logDefinitionId, syntheticNotice } from '../src/daily-contract.js';

test('local date follows the selected timezone across midnight', () => {
  const instant = new Date('2026-11-18T20:15:00Z');
  assert.equal(localDateAt('Asia/Kolkata', instant), '2026-11-19');
  assert.equal(localDateAt('America/Los_Angeles', instant), '2026-11-18');
});

test('two signed sessions with durable check-in, cart, quotes and orders', async ({ mock }) => {
  const databaseUrl = process.env.RB_TEST_DATABASE_URL;
  assert(databaseUrl, 'RB_TEST_DATABASE_URL must point at a disposable migrated database.');
  const issuer = new URL('http://127.0.0.1:54321/auth/v1');
  const { publicKey, privateKey } = await generateKeyPair('ES256');
  const verify = sessionVerifier(issuer, createLocalJWKSet({ keys: [await exportJWK(publicKey)] }));
  const userA = randomUUID();
  const userB = randomUUID();
  const sign = (sub: string, audience = 'authenticated', expiry = '10m') =>
    new SignJWT({ role: 'authenticated' }).setProtectedHeader({ alg: 'ES256' }).setSubject(sub)
      .setIssuer(issuer.href).setAudience(audience).setExpirationTime(expiry).sign(privateKey);
  const tokenA = await sign(userA);
  const tokenB = await sign(userB);
  let pool = new Pool({ connectionString: databaseUrl });
  let app = await createApp(pool, verify);
  await app.init();

  const request = async (method: 'GET' | 'PATCH' | 'PUT' | 'POST' | 'DELETE', url: string, token?: string, payload?: object, key?: string) => {
    const result = await app.inject({
      method, url, payload,
      headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...(key ? { 'idempotency-key': key } : {}) },
    });
    return { status: result.statusCode, body: result.json(), headers: result.headers };
  };
  const today = localDateAt('Asia/Kolkata');
  const range = { from: '2020-01-01', to: '2020-01-07' };
  const progress = '/v1/me/progress?' + new URLSearchParams(range);
  const logUrl = '/v1/me/logs/2020-01-03';
  const input = {
    base_revision: 0, timezone: 'Asia/Kolkata', definition_version_id: logDefinitionId, status: 'complete',
    answers: [{ question_key: 'mood', value_type: 'single_select', value: 'okay', source: 'manual' }], dose_outcomes: [],
  };
  const grant = { ...syntheticNotice, action: 'grant' };

  try {
    for (const invalid of [undefined, 'forged.token', await sign(userA, 'wrong-aud'), await sign(userA, 'authenticated', '1s ago')]) {
      assert.equal((await request('GET', '/v1/me', invalid)).status, 401);
    }
    const profile = await request('GET', '/v1/me', tokenA);
    assert.equal(profile.body.data.user_id, userA);
    assert.equal((await request('GET', '/v1/admin/catalogue/tests')).status, 401);
    assert.equal((await request('GET', '/v1/admin/catalogue/tests', tokenA)).status, 403);
    const visibility = await request('GET', '/v1/app/layouts/catalogue-visibility');
    assert.equal(visibility.status, 200);
    assert.match(String(visibility.headers['x-catalogue-revision']), /^[1-9]\d*$/);
    assert.deepEqual(Object.keys(visibility.body.data).sort(), ['hidden', 'published_at', 'revision']);
    assert.equal(profile.headers['cache-control'], 'private, no-store');
    assert.equal((await request('PATCH', '/v1/me', tokenA, { base_revision: 1, user_id: userB })).status, 422);
    assert.equal((await request('PATCH', '/v1/me', tokenA, { base_revision: 1, display_name: 'Synthetic' })).body.data.revision, 2);
    assert.equal((await request('PATCH', '/v1/me', tokenA, { base_revision: 1, display_name: null })).status, 409);
    assert.equal((await request('PATCH', '/v1/me', tokenA, { base_revision: 2, display_name: null })).body.data.display_name, null);
    assert.equal((await request('GET', '/v1/me/bootstrap', tokenA)).body.data.today_log_status, 'none');

    assert.equal((await request('PUT', logUrl, tokenA, input, 'daily-create')).status, 403);
    assert.equal((await request('PUT', '/v1/me/consents', tokenA, { ...grant, policy_version: 'unknown' }, 'consent-grant')).status, 422);
    const [first, repeat] = await Promise.all(Array.from({ length: 2 }, () =>
      request('PUT', '/v1/me/consents', tokenA, grant, 'consent-grant')));
    assert.equal(first.status, 200);
    assert.deepEqual(first.body, repeat.body);
    assert.equal((await request('GET', '/v1/me/consents', tokenA)).body.data.length, 1);
    assert.deepEqual((await request('GET', '/v1/me/consents', tokenB)).body.data, []);
    assert.equal((await request('PUT', '/v1/me/consents', tokenA, { ...grant, action: 'revoke' }, 'consent-grant')).status, 409);

    const [saved, concurrent] = await Promise.all([
      request('PUT', logUrl, tokenA, input, 'daily-create'),
      request('PUT', logUrl, tokenA, input, 'daily-create'),
    ]);
    assert.equal(saved.status, 200);
    assert.deepEqual(concurrent.body, saved.body);
    assert.equal(saved.body.data.revision, 1);
    assert.equal(saved.body.data.retrospective, true);
    assert.equal((await request('GET', logUrl, tokenB)).status, 404);
    assert.deepEqual((await request('GET', progress, tokenB)).body.data.logging, { complete: 0, partial: 0, expected: 7 });
    assert.equal((await request('PUT', logUrl, tokenA, input, 'another-key')).body.error.code, 'REVISION_CONFLICT');
    assert.equal((await request('PUT', logUrl, tokenA, { ...input, base_revision: 1 }, 'daily-create')).body.error.code, 'IDEMPOTENCY_CONFLICT');
    assert.equal((await request('PUT', `/v1/me/logs/${today}`, tokenA, { ...input, status: 'partial', answers: [] }, 'today-log')).status, 200);
    assert.equal((await request('GET', '/v1/me/bootstrap', tokenA)).body.data.today_log_status, 'partial');

    assert.equal((await request('POST', '/v1/carts', undefined, undefined, 'cart-open-a')).status, 401);
    const opened = await request('POST', '/v1/carts', tokenA, undefined, 'cart-open-a');
    assert.equal(opened.status, 201);
    const cartUrl = '/v1/carts/' + opened.body.data.id;
    const testLine = cartUrl + '/items/' + randomUUID();
    const skuLine = cartUrl + '/items/' + randomUUID();
    const testItem = { kind: 'test', subject_id: 'a0000000-0000-4000-8000-000000000001', quantity: 1, base_revision: 1 };
    const skuItem = { kind: 'sku', subject_id: 'b0000000-0000-4000-8000-000000000002', quantity: 1, base_revision: 2 };
    const [addedKit, kitRetry] = await Promise.all([
      request('PUT', testLine, tokenA, testItem, 'cart-add-kit'),
      request('PUT', testLine, tokenA, testItem, 'cart-add-kit'),
    ]);
    assert.equal(addedKit.status, 200);
    assert.deepEqual(addedKit.body, kitRetry.body);
    assert.equal(addedKit.body.data.items[0].unit_price_paise, 249900);
    assert.equal((await request('PUT', skuLine, tokenA, { ...skuItem, base_revision: 1 }, 'cart-stale')).body.error.code, 'REVISION_CONFLICT');
    assert.equal((await request('PUT', skuLine, tokenA, { ...skuItem, subject_id: 'b0000000-0000-4000-8000-000000000003' }, 'cart-unavailable')).body.error.code, 'ITEM_UNAVAILABLE');
    const addedBoth = await request('PUT', skuLine, tokenA, skuItem, 'cart-add-sku');
    assert.equal(addedBoth.status, 200);
    assert.deepEqual(addedBoth.body.data.items.map((line: { kind: string }) => line.kind), ['test', 'sku']);
    assert.equal(addedBoth.body.data.items[1].option_label, 'Small');
    assert.equal((await request('GET', cartUrl, tokenB)).status, 404);
    assert.equal((await request('PUT', skuLine, tokenB, skuItem, 'cart-other')).status, 404);
    assert.deepEqual((await request('POST', '/v1/carts', tokenB, undefined, 'cart-open-b')).body.data.items, []);
    const quoteUrl = cartUrl + '/quote';
    const quoteRequest = {
      delivery_address_id: 'd0000000-0000-4000-8000-000000000001', currency: 'INR', cart_revision: 3,
    };
    const shippingUrl = '/v1/serviceability/check';
    assert.equal((await request('POST', shippingUrl, undefined, { postal_code: '560001' })).status, 401);
    assert.equal((await request('POST', shippingUrl, tokenA, { postal_code: 'bad' })).status, 422);
    assert.equal((await request('POST', shippingUrl, tokenB, { postal_code: '560001', cart_id: opened.body.data.id })).status, 404);
    assert.equal((await request('POST', shippingUrl, tokenA, { postal_code: '110001' })).body.data.serviceable, false);
    assert.deepEqual((await request('POST', shippingUrl, tokenA, { postal_code: '560001', cart_id: opened.body.data.id })).body.data,
      { serviceable: true, cod_eligible: false, eta_days: 3, reason: null });
    assert.equal((await request('POST', quoteUrl, tokenB, quoteRequest, 'quote-other-cart')).status, 404);
    assert.equal((await request('POST', quoteUrl, tokenA, { ...quoteRequest, cart_revision: 2 }, 'quote-stale')).body.error.code, 'REVISION_CONFLICT');
    assert.equal((await request('POST', quoteUrl, tokenA, { ...quoteRequest, delivery_address_id: randomUUID() }, 'quote-invalid-address')).status, 404);
    const addressesUrl = '/v1/me/addresses';
    const addressDraft = {
      label: 'Sample office', recipient_name: 'Fictional Reviewer', phone: '00000 00000',
      line1: '1 Example Road', city: 'Bengaluru', state: 'Karnataka', postal_code: '560001', country: 'IN',
    };
    assert.equal((await request('GET', addressesUrl)).status, 401);
    assert.equal((await request('POST', addressesUrl, tokenA, { ...addressDraft, postal_code: 'bad' }, 'address-invalid')).status, 422);
    const [createdAddress, replayedAddress] = await Promise.all([
      request('POST', addressesUrl, tokenA, addressDraft, 'address-create'),
      request('POST', addressesUrl, tokenA, addressDraft, 'address-create'),
    ]);
    assert.equal(createdAddress.status, 201);
    assert.deepEqual(replayedAddress.body, createdAddress.body);
    const address = createdAddress.body.data;
    const addressUrl = addressesUrl + '/' + address.id;
    const addressList = await request('GET', addressesUrl, tokenA);
    assert.deepEqual(addressList.body.data, [address]);
    assert.equal(addressList.headers['cache-control'], 'private, no-store');
    assert.deepEqual((await request('GET', addressesUrl, tokenB)).body.data, []);
    assert.equal((await request('PATCH', addressUrl, tokenB, { ...addressDraft, base_revision: 1 }, 'address-foreign-edit')).status, 404);
    assert.equal((await request('DELETE', addressUrl + '?base_revision=1', tokenB, undefined, 'address-foreign-delete')).status, 404);

    const savedQuoteInput = { ...quoteRequest, delivery_address_id: address.id, delivery_address_revision: 1 };
    const otherCart = (await request('POST', '/v1/carts', tokenB, undefined, 'cart-open-b')).body.data;
    assert.equal((await request('POST', `/v1/carts/${otherCart.id}/quote`, tokenB, { ...savedQuoteInput, cart_revision: otherCart.revision }, 'address-foreign-quote')).status, 404);
    const addressQuote = await request('POST', quoteUrl, tokenA, savedQuoteInput, 'address-review');
    assert.equal(addressQuote.status, 200);
    assert(!JSON.stringify(addressQuote.body).includes(addressDraft.line1));
    assert.equal((await request('PATCH', addressUrl, tokenA, { ...addressDraft, postal_code: '110001', base_revision: 1 }, 'address-edit')).body.data.revision, 2);
    assert.equal((await request('PATCH', addressUrl, tokenA, { ...addressDraft, base_revision: 1 }, 'address-stale')).body.error.code, 'ADDRESS_CHANGED');
    assert.equal((await request('DELETE', addressUrl + '?base_revision=1', tokenA, undefined, 'address-stale-delete')).body.error.code, 'ADDRESS_CHANGED');
    assert.equal((await request('POST', quoteUrl, tokenA, { ...savedQuoteInput, delivery_address_revision: 2 }, 'address-unserved')).body.error.code, 'DELIVERY_UNSUPPORTED');
    const quotedOrder = { quote_id: addressQuote.body.data.id, quote_revision: 1, payment_method: 'online' };
    assert.equal((await request('POST', '/v1/orders', tokenA, quotedOrder, 'address-order')).body.error.code, 'ADDRESS_CHANGED');
    assert.equal((await request('PATCH', addressUrl, tokenA, { ...addressDraft, base_revision: 2 }, 'address-restore')).body.data.revision, 3);
    const quote = await request('POST', quoteUrl, tokenA, quoteRequest, 'cart-quote-first');
    assert.equal(quote.status, 200);
    assert.equal(quote.body.data.subtotal_paise, 269800);
    assert.equal(quote.body.data.shipping_paise, 9900);
    assert.equal(quote.body.data.total_paise, 279700);
    assert.equal(quote.body.data.cart_revision, 3);
    assert.deepEqual(quote.body.data.eligible_methods, []);
    assert.deepEqual(quote.body.data.allocations.map((line: { final_paise: number }) => line.final_paise), [249900, 19900]);
    assert(Date.parse(quote.body.data.expires_at) > Date.now());
    assert.deepEqual((await request('POST', quoteUrl, tokenA, quoteRequest, 'cart-quote-first')).body, quote.body);
    assert.equal((await request('POST', quoteUrl, tokenA, { ...quoteRequest, cart_revision: 2 }, 'cart-quote-first')).body.error.code, 'IDEMPOTENCY_CONFLICT');

    const [qtyA, qtyB] = await Promise.all([
      request('PUT', skuLine, tokenA, { ...skuItem, base_revision: 3, quantity: 2 }, 'cart-qty-a'),
      request('PUT', skuLine, tokenA, { ...skuItem, base_revision: 3, quantity: 3 }, 'cart-qty-b'),
    ]);
    assert.deepEqual([qtyA.status, qtyB.status].sort(), [200, 409]);
    const updatedCart = [qtyA, qtyB].find(result => result.status === 200)!.body;
    assert.deepEqual((await request('GET', cartUrl, tokenA)).body, updatedCart);

    const client = await pool.connect();
    try {
      await client.query('begin');
      await client.query("select set_config('rb.user_id', $1, true)", [userB]);
      assert.equal((await client.query('select id from rb_private.daily_logs')).rowCount, 0);
      await client.query('rollback');
      assert.equal((await client.query('select user_id from rb_private.profiles')).rowCount, 0);
      await assert.rejects(client.query('update rb_private.audit_events set created_at = now()'), { code: '42501' });
    } finally {
      client.release();
    }

    await app.close();
    await pool.end();
    pool = new Pool({ connectionString: databaseUrl });
    app = await createApp(pool, verify);
    await app.listen(0, '127.0.0.1');

    assert.deepEqual((await request('PUT', logUrl, tokenA, input, 'daily-create')).body, saved.body);
    assert.deepEqual((await request('POST', '/v1/carts', tokenA, undefined, 'cart-resume')).body, updatedCart);
    const removed = await request('DELETE', testLine + '?base_revision=4', tokenA, undefined, 'cart-remove');
    assert.equal(removed.status, 200);
    assert.equal(removed.body.data.items.length, 1);
    assert.deepEqual((await request('DELETE', testLine + '?base_revision=4', tokenA, undefined, 'cart-remove')).body, removed.body);
    const ordersUrl = '/v1/orders';
    const oldOrder = { quote_id: quote.body.data.id, quote_revision: 1, payment_method: 'online' };
    assert.equal((await request('POST', ordersUrl, undefined, oldOrder, 'order-guest')).status, 401);
    assert.equal((await request('POST', ordersUrl, tokenB, oldOrder, 'order-foreign-quote')).status, 404);
    assert.equal((await request('POST', ordersUrl, tokenA, oldOrder, 'order-stale-cart')).body.error.code, 'REVISION_CONFLICT');
    const price = await request('POST', quoteUrl, tokenA, { ...savedQuoteInput, cart_revision: 5, delivery_address_revision: 3 }, 'cart-new-price');
    assert.equal(price.status, 200);
    const otherPrice = await request('POST', quoteUrl, tokenA, { ...quoteRequest, cart_revision: 5 }, 'cart-other-price');
    assert.equal(otherPrice.status, 200);
    const orderInput = { ...oldOrder, quote_id: price.body.data.id };
    assert.equal((await request('POST', ordersUrl, tokenA, { ...orderInput, quote_revision: 2 }, 'order-stale-quote')).body.error.code, 'QUOTE_REVISION_CONFLICT');
    assert.equal((await request('POST', ordersUrl, tokenA, { ...orderInput, payment_method: 'cod' }, 'order-cod')).status, 422);
    const [order, orderRetry] = await Promise.all([
      request('POST', ordersUrl, tokenA, orderInput, 'order-place'),
      request('POST', ordersUrl, tokenA, orderInput, 'order-place-second-key'),
    ]);
    assert.equal(order.status, 201);
    assert.deepEqual(orderRetry.body, order.body);
    assert.deepEqual((await request('POST', ordersUrl, tokenA, orderInput, 'order-place')).body, order.body);
    assert.equal((await request('POST', ordersUrl, tokenA, oldOrder, 'order-place')).body.error.code, 'IDEMPOTENCY_CONFLICT');
    assert.equal(order.body.data.payment_state, 'pending');
    assert.equal(order.body.data.fulfillment_state, 'sandbox_only');
    assert.equal(order.body.data.total_paise, price.body.data.total_paise);
    assert.equal(order.body.data.items[0].kind, 'sku');
    assert.equal(order.body.data.items[0].option_label, 'Small');
    assert.equal(order.body.data.items[0].final_paise, price.body.data.subtotal_paise);
    const removeAddress = () => request('DELETE', addressUrl + '?base_revision=3', tokenA, undefined, 'address-delete');
    const deleted = await removeAddress();
    assert.equal(deleted.status, 200);
    assert.deepEqual((await removeAddress()).body, deleted.body);
    assert.deepEqual((await request('GET', addressesUrl, tokenA)).body.data, []);
    assert.equal((await request('POST', addressesUrl, tokenA, addressDraft, 'address-create')).status, 404);
    assert.deepEqual((await request('POST', ordersUrl, tokenA, orderInput, 'address-order-after-delete')).body, order.body);
    const orderUrl = ordersUrl + '/' + order.body.data.id;
    assert.deepEqual((await request('GET', orderUrl, tokenA)).body, order.body);
    assert.equal((await request('GET', orderUrl, tokenB)).status, 404);
    assert.deepEqual((await request('GET', ordersUrl, tokenB)).body.data, []);
    assert.deepEqual((await request('GET', ordersUrl, tokenA)).body.data, [order.body.data]);
    assert.equal((await request('GET', ordersUrl + '?cursor=' + order.body.data.id, tokenB)).status, 422);
    mock.timers.enable({ apis: ['Date'], now: Date.parse(otherPrice.body.data.expires_at) + 1000 });
    try {
      const currentToken = await sign(userA);
      const expired = await request('POST', ordersUrl, currentToken, { ...orderInput, quote_id: otherPrice.body.data.id }, 'order-expired');
      assert.equal(expired.body.error.code, 'QUOTE_EXPIRED');
      assert.deepEqual((await request('POST', ordersUrl, currentToken, orderInput, 'order-recover-after-expiry')).body, order.body);
    } finally {
      mock.timers.reset();
    }
    assert.deepEqual((await request('GET', cartUrl, tokenA)).body.data, { id: opened.body.data.id, revision: 6, currency: 'INR', items: [] });
    assert.equal((await request('POST', quoteUrl, tokenA, { ...quoteRequest, cart_revision: 6 }, 'cart-quote-empty')).body.error.code, 'EMPTY_CART');

    const clientAPI = createDailyClient(await app.getUrl(), () => tokenA);
    const { data, response } = await clientAPI.GET('/v1/me/progress', { params: { query: range } });
    assert.equal(response.status, 200);
    assert.deepEqual(data?.data.logging, { complete: 1, partial: 0, expected: 7 });
    assert.equal((await request('PUT', '/v1/me/consents', tokenA, { ...grant, action: 'revoke' }, 'consent-revoke')).status, 200);
    assert.equal((await request('PUT', logUrl, tokenA, input, 'daily-create')).status, 403);
    assert.equal((await request('GET', '/v1/me/consents', tokenA)).body.data.length, 2);
    const firstPage = await request('GET', '/v1/me/consents?limit=1', tokenA);
    const cursor = firstPage.body.meta.next_cursor;
    assert.equal(firstPage.body.data[0].action, 'revoke');
    const secondPage = await request('GET', `/v1/me/consents?limit=1&cursor=${cursor}`, tokenA);
    assert.equal(secondPage.body.data[0].action, 'grant');
    assert.equal(secondPage.body.meta.next_cursor, null);
    assert.equal((await request('GET', `/v1/me/consents?cursor=${cursor}`, tokenB)).status, 422);
  } finally {
    await app.close();
    await pool.end();
  }
});
