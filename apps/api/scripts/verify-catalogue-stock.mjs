import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import { Pool } from 'pg';
import { sealGatewayCredentials } from '../dist/src/gateway-credentials.js';
import { createApp, sessionVerifier } from '../dist/src/app.js';

const { RB_TEST_DATABASE_URL: databaseUrl, RB_TEST_LAYOUT_PUBLISHER_ID: publisher, RB_TEST_ADMIN_DATABASE_URL: adminUrl } = process.env;
assert(databaseUrl && publisher && adminUrl, 'Use a migrated disposable database and a synthetic publisher.');
const issuer = new URL('http://127.0.0.1:54321/auth/v1');
const { publicKey, privateKey } = await generateKeyPair('ES256');
const verify = sessionVerifier(issuer, createLocalJWKSet({ keys: [await exportJWK(publicKey)] }));
const sign = subject => new SignJWT({ role: 'authenticated' })
  .setProtectedHeader({ alg: 'ES256' }).setSubject(subject).setIssuer(issuer.href)
  .setAudience('authenticated').setExpirationTime('10m').sign(privateKey);
const [staff, customer, otherCustomer] = await Promise.all([sign(publisher), sign(randomUUID()), sign(randomUUID())]);
const pool = new Pool({ connectionString: databaseUrl });
const admin = new Pool({ connectionString: adminUrl });
const app = await createApp(pool, verify);
const originalFetch = globalThis.fetch;
process.env.RB_RAZORPAY_TEST_ENABLED = '1';
process.env.RB_GATEWAY_ENCRYPTION_KEY = '42'.repeat(32);

async function request(method, url, token, payload, key = randomUUID()) {
  const response = await app.inject({
    method, url, payload,
    headers: token ? { authorization: `Bearer ${token}`, 'idempotency-key': key } : {},
  });
  return { status: response.statusCode, body: response.json() };
}

try {
  await app.init();
  const product = '/v1/admin/catalogue/products/sample-storage-pouch';
  const path = product + '/stock';
  const publicPath = '/v1/catalog/products/sample-storage-pouch';
  const original = await request('GET', publicPath);
  assert.equal(original.status, 200);
  assert.equal((await request('GET', path)).status, 401);
  assert.equal((await request('GET', path, customer)).status, 403);
  const read = await request('GET', path, staff);
  assert.equal(read.status, 200, JSON.stringify(read.body));
  const [small, large] = read.body.data;
  assert.equal(small.on_hand, null);
  assert.equal(small.revision, 1);
  const input = { item_id: small.item_id, base_revision: 1, on_hand: 0, reason: 'Opening count' };
  assert.equal((await request('PUT', path, customer, input)).status, 403);
  for (const invalid of [{ on_hand: -1 }, { on_hand: 0.5 }, { reason: ' ' }]) {
    assert.equal((await request('PUT', path, staff, { ...input, ...invalid })).status, 422);
  }
  assert.equal((await request('PUT', path, staff, { ...input, item_id: randomUUID() })).status, 404);
  const key = randomUUID();
  const [save, replay] = await Promise.all([
    request('PUT', path, staff, input, key), request('PUT', path, staff, input, key),
  ]);
  assert.equal(save.status, 200, JSON.stringify(save.body));
  assert.deepEqual(save, replay);
  assert.deepEqual(save.body.data, { ...small, on_hand: 0, revision: 2 });
  const unavailable = structuredClone(original);
  unavailable.body.data.skus[0].available = false;
  assert.deepEqual(await request('GET', publicPath), unavailable);
  const different = await request('PUT', path, staff, { ...input, reason: 'Different reason' }, key);
  assert.equal(different.body.error.code, 'IDEMPOTENCY_CONFLICT');

  const edits = await Promise.all([8, 12].map(on_hand =>
    request('PUT', path, staff, { ...input, base_revision: 2, on_hand, reason: 'Received shipment' })));
  const winner = edits.find(edit => edit.status === 200);
  const conflict = edits.find(edit => edit.status === 409);
  assert.equal(winner?.body.data.revision, 3);
  assert.equal(conflict?.body.error.code, 'REVISION_CONFLICT');
  assert.deepEqual((await request('GET', path, staff)).body.data, [winner.body.data, large]);
  assert.deepEqual(await request('GET', publicPath), original);
  const audit = await pool.connect();
  try {
    await audit.query('begin');
    await audit.query("select set_config('rb.user_id', $1, true)", [publisher]);
    const { rows } = await audit.query(
      `select previous ->> 'reason' as reason, result ->> 'on_hand' as count
       from rb_private.catalogue_copy_audit where actor = $1 and idempotency_key = $2 and operation = 'stock'`,
      [publisher, key],
    );
    assert.deepEqual(rows, [{ reason: 'Opening count', count: '0' }]);
  } finally {
    await audit.query('rollback');
    audit.release();
  }

  const created = await request('POST', '/v1/admin/catalogue/tests', staff, {
    domain: 'gut', title: 'Synthetic stock verification', description: '',
    specimen_type: 'sample', eligibility_summary: 'Synthetic only', price_paise: 10000,
  });
  assert.equal(created.status, 201, JSON.stringify(created.body));
  const id = created.body.data.id;
  const kit = '/v1/admin/catalogue/kits/' + id;
  const kitStock = { item_id: id, base_revision: 1, on_hand: 42, reason: 'Opening kit count' };
  assert.equal((await request('PUT', kit + '/stock', staff, kitStock)).body.data.on_hand, 42);
  assert.equal((await request('GET', kit + '/stock', staff)).body.data[0].on_hand, 42);
  const setCount = { ...kitStock, base_revision: 2, on_hand: 1 };
  assert.equal((await request('PUT', kit + '/stock', staff, setCount)).status, 200);
  const testPath = '/v1/catalog/tests/' + id;
  const kitPublication = kit + '/publication';
  const testPublication = '/v1/admin/catalogue/tests/' + id + '/publication';
  for (const publication of [testPublication, kitPublication]) {
    const result = await request('PUT', publication, staff, { base_revision: 1, status: 'published' });
    assert.equal(result.status, 200, JSON.stringify(result.body));
  }
  const available = async () => (await request('GET', testPath)).body.data.kit_available;
  assert.equal(await available(), true);

  async function buyer(token) {
    const opened = await request('POST', '/v1/carts', token);
    assert.ok([200, 201].includes(opened.status), JSON.stringify(opened.body));
    const cartPath = '/v1/carts/' + opened.body.data.id;
    const linePath = cartPath + '/items/' + randomUUID();
    const add = { kind: 'test', subject_id: id, quantity: 1, base_revision: opened.body.data.revision };
    assert.equal((await request('PUT', linePath, token, { ...add, quantity: 2 })).body.error.code, 'ITEM_UNAVAILABLE');
    const cart = await request('PUT', linePath, token, add);
    assert.equal(cart.status, 200, JSON.stringify(cart.body));
    const quote = await request('POST', cartPath + '/quote', token, {
      delivery_address_id: 'd0000000-0000-4000-8000-000000000001', currency: 'INR',
      cart_revision: cart.body.data.revision,
    });
    assert.equal(quote.status, 200, JSON.stringify(quote.body));
    return {
      token, linePath, cartPath, cart: cart.body.data, key: randomUUID(),
      order: { quote_id: quote.body.data.id, quote_revision: quote.body.data.revision, payment_method: 'online' },
    };
  }

  const place = buyer => request('POST', '/v1/orders', buyer.token, buyer.order, buyer.key);
  const shoppers = await Promise.all([buyer(customer), buyer(otherCustomer)]);
  const outcomes = await Promise.all(shoppers.map(place));
  assert.deepEqual(outcomes.map(result => result.status).sort(), [201, 422]);
  const winnerIndex = outcomes.findIndex(result => result.status === 201);
  const ordered = outcomes[winnerIndex].body.data;
  const successfulBuyer = shoppers[winnerIndex];
  const waitingBuyer = shoppers[1 - winnerIndex];
  assert.equal(outcomes[1 - winnerIndex].body.error.code, 'ITEM_UNAVAILABLE');
  assert.deepEqual(await place(successfulBuyer), outcomes[winnerIndex]);
  assert.deepEqual((await request('GET', waitingBuyer.cartPath, waitingBuyer.token)).body.data, waitingBuyer.cart);
  assert.equal(await available(), false);

  const paymentPath = order => '/v1/orders/' + order.id + '/test-payment';
  const ageReservation = order => admin.query(
    "update rb_private.sandbox_stock_reservations set expires_at = now() - interval '1 second' where order_id = $1", [order.id],
  );
  await ageReservation(ordered);
  assert.equal(await available(), true);
  for (const method of ['GET', 'POST']) {
    assert.equal((await request(method, paymentPath(ordered), successfulBuyer.token)).body.data.status, 'expired');
  }
  const second = await place(waitingBuyer);
  assert.equal(second.status, 201, JSON.stringify(second.body));

  await admin.query("update rb_private.gateway_settings set sealed_credentials = $1 where singleton", [
    sealGatewayCredentials({ key_id: 'rzp_test_reservations', key_secret: 'fixture-only' }),
  ]);
  const payingOrder = second.body.data;
  let gatewayOnline = false;
  let providerStatus = 'created';
  let amountPaid = 0;
  globalThis.fetch = async url => {
    assert.equal(new URL(url).origin, 'https://api.razorpay.com');
    assert.equal(new URL(url).searchParams.get('reference_id'), payingOrder.id);
    if (!gatewayOnline) throw new Error('Simulated upstream timeout');
    return Response.json({ payment_links: [{
      reference_id: payingOrder.id, amount: payingOrder.total_paise, currency: 'INR',
      amount_paid: amountPaid, status: providerStatus, short_url: 'https://rzp.io/i/reservation-check',
    }] });
  };
  const paymentTimeout = await request('POST', paymentPath(payingOrder), waitingBuyer.token);
  assert.equal(paymentTimeout.status, 503);
  assert.equal(paymentTimeout.body.error.code, 'PAYMENT_PROVIDER_UNAVAILABLE');
  await ageReservation(payingOrder);
  assert.equal(await available(), false);
  assert.equal((await request('GET', paymentPath(payingOrder), waitingBuyer.token)).body.data.status, 'pending');
  gatewayOnline = true;
  assert.equal((await request('POST', paymentPath(payingOrder), waitingBuyer.token)).body.data.status, 'created');
  providerStatus = 'expired';
  amountPaid = 1;
  assert.equal((await request('POST', paymentPath(payingOrder), waitingBuyer.token)).body.data.status, 'partially_paid');
  assert.equal(await available(), false);
  amountPaid = 0;
  assert.equal((await request('POST', paymentPath(payingOrder), waitingBuyer.token)).body.data.status, 'expired');
  assert.equal((await request('GET', paymentPath(payingOrder), waitingBuyer.token)).body.data.status, 'expired');
  assert.equal(await available(), true);
  const finalBuyer = await buyer(successfulBuyer.token);
  const paid = await place(finalBuyer);
  assert.equal(paid.status, 201, JSON.stringify(paid.body));
  globalThis.fetch = async url => {
    assert.equal(new URL(url).searchParams.get('reference_id'), paid.body.data.id);
    const order = paid.body.data;
    return Response.json({ payment_links: [{
      reference_id: order.id, amount: order.total_paise, currency: 'INR', amount_paid: order.total_paise,
      status: 'paid', short_url: 'https://rzp.io/i/reservation-check',
    }] });
  };
  assert.equal((await request('POST', paymentPath(paid.body.data), finalBuyer.token)).body.data.status, 'paid');
  await ageReservation(paid.body.data);
  assert.equal(await available(), false);

  assert.equal((await request('PUT', kit + '/publication', staff, { base_revision: 2, status: 'archived' })).status, 200);
  const archived = await request('PUT', kit + '/stock', staff, { ...kitStock, base_revision: 3, on_hand: 41 });
  assert.equal(archived.body.error.code, 'CATALOGUE_ARCHIVED');
  console.log('Catalogue stock checks passed: staff permissions, unset and zero, variant isolation, audit, duplicate retry, concurrent edits, archived kit, public API privacy, last-unit checkout, idempotent order retries, reservation expiry, and payment lifecycle.');
} finally {
  globalThis.fetch = originalFetch;
  await admin.end();
  await app.close();
  await pool.end();
}
