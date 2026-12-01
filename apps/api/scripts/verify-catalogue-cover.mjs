import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import sharp from 'sharp';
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
  return { status: res.statusCode, body: res.headers['content-type']?.includes('application/json') ? res.json() : res.rawPayload, headers: res.headers };
};

try {
  await app.init();
  const created = await request('POST', '/v1/admin/catalogue/tests', staff, {
    domain: 'gut', title: 'Synthetic cover verification', description: '',
    specimen_type: 'sample', eligibility_summary: 'Synthetic only', price_paise: 10000,
  }, randomUUID());
  assert.equal(created.status, 201, JSON.stringify(created.body));
  const id = created.body.data.id;
  const test = '/v1/admin/catalogue/tests/' + id;
  const kit = '/v1/admin/catalogue/kits/' + id;
  const path = kit + '/cover';
  assert.equal((await request('GET', path)).status, 401);
  assert.equal((await request('GET', path, customer)).status, 403);
  assert.deepEqual((await request('GET', path, staff)).body.data, { revision: 1, cover: null });

  const png = await sharp(randomBytes(200 * 200 * 3), {
    raw: { width: 200, height: 200, channels: 3 },
  }).png().toBuffer();
  assert.ok(png.length > 16384, 'Upload must exceed the default API body limit');
  const image = { base64: png.toString('base64'), alt_text: 'Synthetic catalogue cover' };
  const input = { base_revision: 1, image };
  assert.equal((await request('PUT', path, customer, input, randomUUID())).status, 403);
  const bad = await request('PUT', path, staff, {
    ...input, image: { ...image, base64: 'aGVsbG8=' },
  }, randomUUID());
  assert.equal(bad.body.error.code, 'COVER_IMAGE_INVALID');
  const oversized = await request('PUT', path, staff, {
    ...input, image: { ...image, base64: 'A'.repeat(1_060_000) },
  }, randomUUID());
  assert.equal(oversized.status, 413, JSON.stringify(oversized.body));

  const key = randomUUID();
  const [saved, replay] = await Promise.all(Array.from({ length: 2 }, () =>
    request('PUT', path, staff, input, key)));
  assert.equal(saved.status, 200, JSON.stringify(saved.body));
  assert.deepEqual(saved.body, replay.body);
  assert.equal(saved.body.data.revision, 2);
  assert.equal((await request('PUT', path, staff, input, randomUUID())).body.error.code, 'REVISION_CONFLICT');
  const cover = saved.body.data.cover;
  assert.equal(cover.alt_text, image.alt_text);
  assert.equal((await request('GET', path + '/preview', customer)).status, 403);
  const draft = await request('GET', path + '/preview', staff);
  assert.equal(draft.status, 200);
  assert.equal(draft.headers['cache-control'], 'private, no-store');
  assert.equal(draft.headers['content-type'], 'image/jpeg');
  const meta = await sharp(draft.body).metadata();
  assert.equal(meta.width, cover.width);
  assert.equal(meta.height, cover.height);

  const hidden = await request('GET', cover.url);
  assert.equal(hidden.status, 404);
  assert.equal(hidden.headers['cache-control'], 'private, no-store');
  const publish = async (item, revision, status) => {
    const result = await request('PUT', item + '/publication', staff, {
      base_revision: revision, status,
    }, randomUUID());
    assert.equal(result.status, 200, JSON.stringify(result.body));
  };
  await publish(kit, 1, 'published');
  assert.equal((await request('GET', cover.url)).status, 404);
  await publish(test, 1, 'published');
  const publicCover = await request('GET', cover.url);
  assert.equal(publicCover.status, 200);
  assert.deepEqual(publicCover.body, draft.body);
  assert.match(publicCover.headers['cache-control'], /^public, max-age=60/);
  const publicTest = await request('GET', '/v1/catalog/tests/' + id);
  assert.deepEqual(publicTest.body.data.media[0], cover);

  const products = await request('GET', '/v1/catalog/products');
  const product = products.body.data[0];
  assert.ok(product, 'Seed at least one published synthetic product');
  const productPath = '/v1/admin/catalogue/products/' + product.slug + '/cover';
  const productDraft = await request('GET', productPath, staff);
  assert.equal(productDraft.status, 200, JSON.stringify(productDraft.body));
  const productSave = await request('PUT', productPath, staff, {
    ...input, base_revision: productDraft.body.data.revision,
  }, randomUUID());
  assert.equal(productSave.status, 200, JSON.stringify(productSave.body));
  const productCover = productSave.body.data.cover;
  const productDetail = '/v1/catalog/products/' + product.slug;
  assert.deepEqual((await request('GET', productDetail)).body.data.media, [productCover, ...product.media]);
  assert.equal((await request('GET', productCover.url)).status, 200);
  const removed = await request('PUT', productPath, staff, {
    base_revision: productSave.body.data.revision, image: null,
  }, randomUUID());
  assert.equal(removed.status, 200);
  assert.equal((await request('GET', productCover.url)).status, 404);
  assert.deepEqual((await request('GET', productDetail)).body.data.media, product.media);

  await publish(test, 2, 'unpublished');
  assert.equal((await request('GET', cover.url)).status, 404);
  console.log('Catalogue covers: upload limits, publisher access, retry, conflicts, private preview, publication, and removal passed.');
} finally {
  await app.close();
  await pool.end();
}
