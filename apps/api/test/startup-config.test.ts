import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startupConfig } from '../src/startup-config.js';

const local = {
  RB_SYNTHETIC_PILOT: '1',
  DATABASE_URL: 'postgresql://api:example@localhost/rhythm',
  SUPABASE_AUTH_ISSUER: 'http://127.0.0.1:55433',
};
const staging = {
  ...local,
  RB_API_PROFILE: 'staging',
  SUPABASE_AUTH_ISSUER: 'https://testproject.supabase.co/auth/v1',
  WEB_ORIGIN: 'https://staging.example.com/',
};

test('local startup keeps its loopback-only issuer and binding', () => {
  assert.equal(startupConfig(local).host, '127.0.0.1');
  assert.throws(() => startupConfig({ ...staging, RB_API_PROFILE: 'local' }), /loopback/);
});

test('staging uses a single HTTPS browser origin and verified database TLS', () => {
  const config = startupConfig({ ...staging, PORT: '8040', RB_DATABASE_CA_PEM: 'staging CA' });
  assert.equal(config.host, '0.0.0.0');
  assert.equal(config.port, 8040);
  assert.equal(config.webOrigin, 'https://staging.example.com');
  assert.deepEqual(config.database.ssl, { rejectUnauthorized: true, ca: 'staging CA' });
});

test('staging rejects unsafe or production configuration', () => {
  assert.throws(() => startupConfig({ ...staging, RB_SYNTHETIC_PILOT: '0' }), /SYNTHETIC/);
  assert.throws(() => startupConfig({ ...staging, RB_API_PROFILE: 'production' }), /local or staging/);
  assert.throws(() => startupConfig({ ...staging, SUPABASE_AUTH_ISSUER: local.SUPABASE_AUTH_ISSUER }), /managed Supabase/);
  assert.throws(() => startupConfig({ ...staging, SUPABASE_AUTH_ISSUER: 'https://testproject.supabase.co/auth/v1?token=example' }), /base URL/);
  assert.throws(() => startupConfig({ ...staging, WEB_ORIGIN: 'https://staging.example.com/path' }), /single HTTPS/);
  assert.throws(() => startupConfig({ ...staging, DATABASE_URL: local.DATABASE_URL + '?sslmode=disable' }), /without TLS overrides/);
  assert.throws(() => startupConfig({ ...staging, PORT: '0' }), /between 1 and 65535/);
});
