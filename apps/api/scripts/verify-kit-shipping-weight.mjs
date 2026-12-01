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
const request = async (method, url, token, payload, key) => {
  const res = await app.inject({
    method, url, payload,
    headers: { ...(token && { authorization: `Bearer ${token}` }), ...(key && { 'idempotency-key': key }) },
  });
  return { status: res.statusCode, body: res.json(), headers: res.headers };
};

try {
  await app.init();
  const created = await request('POST', '/v1/admin/catalogue/tests', staff, {
    domain: 'gut', title: 'Synthetic weight verification', description: '',
    specimen_type: 'sample', eligibility_summary: 'Synthetic only', price_paise: 10000,
  }, randomUUID());
  assert.equal(created.status, 201, JSON.stringify(created.body));
  const id = created.body.data.id;
  const kit = '/v1/admin/catalogue/kits/' + id;
  const path = kit + '/shipping-weight';
  assert.equal((await request('GET', path)).status, 401);
  assert.equal((await request('GET', path, customer)).status, 403);
  const read = await request('GET', path, staff);
  assert.equal(read.status, 200, JSON.stringify(read.body));
  assert.deepEqual(read.body.data, { id, revision: 1, weight_grams: null });
  const input = { base_revision: 1, weight_grams: 325 };
  assert.equal((await request('PUT', path, customer, input, randomUUID())).status, 403);
  for (const value of [0, -1, 0.5, 100001, '325']) {
    assert.equal((await request('PUT', path, staff, { ...input, weight_grams: value }, randomUUID())).status, 422);
  }
  const key = randomUUID();
  const [saved, replay] = await Promise.all(Array.from({ length: 2 }, () =>
    request('PUT', path, staff, input, key)));
  assert.equal(saved.status, 200, JSON.stringify(saved.body));
  assert.deepEqual(saved.body, replay.body);
  assert.deepEqual(saved.body.data, { id, revision: 2, weight_grams: 325 });
  assert.equal((await request('PUT', path, staff, { ...input, weight_grams: 400 }, key)).body.error.code, 'IDEMPOTENCY_CONFLICT');
  assert.equal((await request('PUT', path, staff, input, randomUUID())).body.error.code, 'REVISION_CONFLICT');
  const cleared = await request('PUT', path, staff, { base_revision: 2, weight_grams: null }, randomUUID());
  assert.deepEqual(cleared.body.data, { id, revision: 3, weight_grams: null });
  assert.deepEqual((await request('GET', path, staff)).body, cleared.body);
  const archived = await request('PUT', kit + '/publication', staff, { base_revision: 1, status: 'archived' }, randomUUID());
  assert.equal(archived.status, 200, JSON.stringify(archived.body));
  assert.equal((await request('PUT', path, staff, { base_revision: 3, weight_grams: 400 }, randomUUID())).body.error.code, 'CATALOGUE_ARCHIVED');
  console.log('Kit shipping weight: access, validation, concurrent replay, conflict, clearing, and archival passed.');
} finally {
  await app.close();
  await pool.end();
}
