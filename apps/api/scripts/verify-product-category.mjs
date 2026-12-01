import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import { Pool } from 'pg';
import { createApp, sessionVerifier } from '../dist/src/app.js';

const { RB_TEST_DATABASE_URL: databaseUrl, RB_TEST_LAYOUT_PUBLISHER_ID: publisher } = process.env;
assert(databaseUrl && publisher, 'Use a migrated disposable database and a synthetic publisher.');
const issuer = new URL('http://127.0.0.1:54321/auth/v1');
const { publicKey, privateKey } = await generateKeyPair('ES256');
const verify = sessionVerifier(issuer, createLocalJWKSet({ keys: [await exportJWK(publicKey)] }));
const sign = subject => new SignJWT({ role: 'authenticated' })
  .setProtectedHeader({ alg: 'ES256' }).setSubject(subject).setIssuer(issuer.href)
  .setAudience('authenticated').setExpirationTime('10m').sign(privateKey);
const [staff, customer] = await Promise.all([sign(publisher), sign(randomUUID())]);
const pool = new Pool({ connectionString: databaseUrl });
const app = await createApp(pool, verify);

async function request(method, url, status, { token, body, key = randomUUID() } = {}) {
  const res = await app.inject({
    method, url, payload: body,
    headers: token ? { authorization: `Bearer ${token}`, 'idempotency-key': key } : {},
  });
  assert.equal(res.statusCode, status, `${method} ${url}: ${res.body}`);
  return res.json();
}

try {
  await app.init();
  const slug = `category-check-${randomUUID()}`;
  const title = 'Synthetic catalogue category check';
  const product = '/v1/admin/catalogue/products/' + slug;
  const copy = product + '/copy';
  const storefront = '/v1/catalog/products/' + slug;
  await request('POST', '/v1/admin/catalogue/products', 201, {
    token: staff, body: { slug, title, description: '', format: 'Pouch', size_label: 'Small', price_paise: 10000 },
  });
  const input = { base_revision: 1, title, description: '', category: 'skin' };
  await request('PUT', copy, 403, { token: customer, body: input });
  await request('PUT', copy, 422, { token: staff, body: { ...input, category: 'unknown' } });
  await request('PUT', '/v1/admin/catalogue/tests/test/copy', 422, { token: staff, body: input });

  const key = randomUUID();
  const [saved, replay] = await Promise.all(Array.from({ length: 2 }, () =>
    request('PUT', copy, 200, { token: staff, body: input, key })));
  assert.deepEqual(saved, replay);
  assert.equal(saved.data.category, 'skin');
  assert.equal(saved.data.revision, 2);
  assert.equal((await request('PUT', copy, 409, {
    token: staff, body: { ...input, category: null }, key,
  })).error.code, 'IDEMPOTENCY_CONFLICT');
  assert.equal((await request('PUT', copy, 409, { token: staff, body: input })).error.code, 'REVISION_CONFLICT');
  await request('GET', storefront, 404);

  const legacy = await request('PUT', copy, 200, {
    token: staff, body: { base_revision: 2, title, description: 'Updated description' },
  });
  assert.equal(legacy.data.category, 'skin');
  await request('PUT', product + '/publication', 200, {
    token: staff, body: { base_revision: 3, status: 'published' },
  });
  assert.equal((await request('GET', storefront, 200)).data.category, 'skin');
  const { data: products } = await request('GET', '/v1/catalog/products', 200);
  assert.equal(products.find(item => item.slug === slug)?.category, 'skin');

  const clear = await request('PUT', copy, 200, {
    token: staff, body: { base_revision: 4, title, description: 'Updated description', category: null },
  });
  assert.equal(clear.data.status, 'published');
  assert.equal(Object.hasOwn(clear.data, 'category'), false);
  assert.equal(Object.hasOwn((await request('GET', storefront, 200)).data, 'category'), false);
  assert.deepEqual(await request('GET', copy, 200, { token: staff }), clear);
  console.log('Product category permissions, validation, retry, stale revision, publication, legacy edit, and clearing passed.');
} finally {
  await app.close();
  await pool.end();
}
