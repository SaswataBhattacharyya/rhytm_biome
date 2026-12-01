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
  const slug = 'sample-storage-pouch';
  const product = '/v1/admin/catalogue/products/' + slug;
  const list = product + '/shipping-weights';
  const storefront = '/v1/catalog/products/' + slug;
  await request('GET', list, 401);
  await request('GET', list, 403, { token: customer });
  const original = await request('GET', storefront, 200);
  const { data: [small, large] } = await request('GET', list, 200, { token: staff });
  assert.ok(small && large, 'Seed the sample pouch with both variants.');
  assert.equal(small.revision, 1);
  assert.equal(small.weight_grams, null);
  const path = product + '/skus/' + small.id + '/shipping-weight';
  const other = product + '/skus/' + large.id + '/shipping-weight';
  const input = { base_revision: 1, weight_grams: 325 };
  await request('PUT', path, 403, { token: customer, body: input });
  await request('PUT', path, 422, { token: staff, body: { ...input, weight_grams: 0.5 } });
  await request('PUT', product + '/skus/' + randomUUID() + '/shipping-weight', 404, { token: staff, body: input });
  const key = randomUUID();
  const [saved, replay] = await Promise.all(Array.from({ length: 2 }, () =>
    request('PUT', path, 200, { token: staff, body: input, key })));
  assert.deepEqual(saved, replay);
  assert.deepEqual(saved.data, { id: small.id, revision: 2, weight_grams: 325 });
  assert.equal((await request('PUT', other, 409, { token: staff, body: input, key })).error.code, 'IDEMPOTENCY_CONFLICT');
  assert.equal((await request('PUT', path, 409, { token: staff, body: input })).error.code, 'REVISION_CONFLICT');
  assert.deepEqual((await request('GET', list, 200, { token: staff })).data.slice(0, 2), [
    { ...small, ...saved.data }, large,
  ]);
  assert.deepEqual(await request('GET', storefront, 200), original);
  const cleared = await request('PUT', path, 200, {
    token: staff, body: { base_revision: 2, weight_grams: null },
  });
  assert.deepEqual(cleared.data, { id: small.id, revision: 3, weight_grams: null });
  assert.deepEqual(await request('GET', path, 200, { token: staff }), cleared);
  const copy = await request('GET', product + '/copy', 200, { token: staff });
  const archive = await request('PUT', product + '/publication', 200, {
    token: staff, body: { base_revision: copy.data.revision, status: 'archived' },
  });
  assert.equal((await request('PUT', path, 409, {
    token: staff, body: { ...input, base_revision: 3 },
  })).error.code, 'CATALOGUE_ARCHIVED');
  const restored = await request('PUT', product + '/publication', 200, {
    token: staff, body: { base_revision: archive.data.revision, status: 'unpublished' },
  });
  await request('PUT', product + '/publication', 200, {
    token: staff, body: { base_revision: restored.data.revision, status: 'published' },
  });
  console.log('Product shipping weights: access, validation, isolation, replay, conflict, clearing, archival and public API privacy passed.');
} finally {
  await app.close();
  await pool.end();
}
