import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import { Pool } from 'pg';
import { createApp, sessionVerifier } from '../dist/src/app.js';

const { RB_TEST_DATABASE_URL: databaseUrl, RB_TEST_LAYOUT_PUBLISHER_ID: publisher } = process.env;
assert(databaseUrl && publisher, 'Use a migrated disposable database with an explicitly granted synthetic publisher.');
const issuer = new URL('http://127.0.0.1:54321/auth/v1');
const { publicKey, privateKey } = await generateKeyPair('ES256');
const verify = sessionVerifier(issuer, createLocalJWKSet({ keys: [await exportJWK(publicKey)] }));
const sign = subject => new SignJWT({ role: 'authenticated' })
  .setProtectedHeader({ alg: 'ES256' }).setSubject(subject).setIssuer(issuer.href)
  .setAudience('authenticated').setExpirationTime('10m').sign(privateKey);
const [publisherToken, customerToken] = await Promise.all([sign(publisher), sign(randomUUID())]);
const pool = new Pool({ connectionString: databaseUrl });
const app = await createApp(pool, verify);
const publicPath = '/v1/app/layouts/catalogue-visibility';
const adminPath = '/v1/admin/content/layouts/catalogue-visibility';
const request = async (method, url, token, payload, key) => {
  const res = await app.inject({
    method, url, payload,
    headers: { ...(token && { authorization: `Bearer ${token}` }), ...(key && { 'idempotency-key': key }) },
  });
  return { status: res.statusCode, body: res.json() };
};

try {
  await app.init();
  const initial = await request('GET', publicPath);
  assert.equal(initial.status, 200);
  const baseline = initial.body.data;
  assert.deepEqual(Object.keys(baseline).sort(), ['hidden', 'published_at', 'revision']);
  assert.equal((await request('GET', adminPath)).status, 401);
  assert.equal((await request('GET', adminPath, customerToken)).status, 403);
  assert.deepEqual(await request('GET', adminPath, publisherToken), initial);
  const input = { base_revision: baseline.revision, hidden: {
    ...baseline.hidden, 'test.description': !baseline.hidden['test.description'],
  } };
  const key = randomUUID();
  assert.equal((await request('PUT', adminPath, customerToken, input, key)).status, 403);
  assert.equal((await request('PUT', adminPath, publisherToken, { ...input, hidden: { ...input.hidden, checkout: true } }, key)).status, 422);
  const [saved, replay] = await Promise.all([
    request('PUT', adminPath, publisherToken, input, key),
    request('PUT', adminPath, publisherToken, input, key),
  ]);
  assert.equal(saved.status, 200, JSON.stringify(saved.body));
  assert.deepEqual(saved, replay);
  assert.deepEqual(saved.body.data.hidden, input.hidden);
  assert.equal(saved.body.data.revision, baseline.revision + 1);
  assert.deepEqual(await request('GET', publicPath), saved);
  const reuse = await request('PUT', adminPath, publisherToken, { ...input, hidden: baseline.hidden }, key);
  assert.equal(reuse.body.error.code, 'IDEMPOTENCY_CONFLICT');
  const stale = await request('PUT', adminPath, publisherToken, input, randomUUID());
  assert.equal(stale.body.error.code, 'REVISION_CONFLICT');

  const restore = { base_revision: baseline.revision + 1, hidden: baseline.hidden };
  const contenders = await Promise.all(Array.from({ length: 2 }, () =>
    request('PUT', adminPath, publisherToken, restore, randomUUID())));
  assert.deepEqual(contenders.map(result => result.status).sort(), [200, 409]);
  const current = await request('GET', publicPath);
  assert.deepEqual(current.body.data.hidden, baseline.hidden);
  assert.equal(current.body.data.revision, baseline.revision + 2);
  assert.deepEqual(await request('PUT', adminPath, publisherToken, input, key), saved);
  assert.deepEqual(await request('GET', publicPath), current);
  console.log('Catalogue visibility: authorization, validation, public read, replay, stale revision, concurrent saves and restore passed.');
} finally {
  await app.close();
  await pool.end();
}
