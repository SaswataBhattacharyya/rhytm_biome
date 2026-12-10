// Run: node --experimental-strip-types --test design-lab/shared/src/debug/logger.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { configureDebug, dlog, redact, safePath, REDACTED, type DebugEntry } from './logger.ts';

const PERSONAL = {
  email: 'asha@example.com', phone: '+91 98765 43210', name: 'Asha Rao', address: '12 MG Road',
  password: 'hunter2', token: 'abc', authorization: 'Bearer abc.def.ghi', mood: 'low', answer: 'itchy scalp',
  note: 'feeling bloated', report: { bacteria: 'x' }, cookie: 'sid=1',
};

test('every known personal field is removed', () => {
  const out = redact({ ...PERSONAL, nested: { ...PERSONAL }, list: [PERSONAL] }) as Record<string, unknown>;
  const text = JSON.stringify(out);
  for (const v of ['asha@example.com', '98765', 'Asha Rao', '12 MG Road', 'hunter2', 'abc.def.ghi', 'itchy scalp', 'feeling bloated', 'sid=1']) {
    assert.ok(!text.includes(v), `leaked ${v}`);
  }
  assert.equal(out.mood, REDACTED);
});

test('ids, statuses and timings are kept', () => {
  const out = redact({ questionId: 'q2', answerId: 'a3', status: 200, ms: 41, path: '/v1/kit-finder', count: 3 });
  assert.deepEqual(out, { questionId: 'q2', answerId: 'a3', status: 200, ms: 41, path: '/v1/kit-finder', count: 3 });
});

test('emails, phones and tokens inside free strings are masked', () => {
  const out = redact({ detail: 'mail asha@example.com or call 9876543210, token eyJa.eyJb.sig' }) as { detail: string };
  assert.ok(!/asha@|9876543210|eyJa/.test(out.detail));
});

test('URLs lose their query string', () => {
  assert.equal(safePath('http://127.0.0.1:8080/v1/me/orders?email=a@b.co#x'), '/v1/me/orders');
});

test('logger respects level, muted areas and never throws on a broken sink', () => {
  const seen: DebugEntry[] = [];
  configureDebug({ level: 'info', mutedAreas: ['cart'], sinks: [(e) => seen.push(e), () => { throw new Error('sink'); }] });
  dlog.debug('nav', 'hidden-by-level');
  dlog.info('cart', 'hidden-by-area');
  dlog.info('kit-finder', 'answered', { questionId: 'q1', answer: 'secret' });
  dlog.timed('api', 'GET /v1/catalog', 812, { status: 200 }, 500);
  assert.deepEqual(seen.map((e) => `${e.level}:${e.area}:${e.event}`), ['info:kit-finder:answered', 'info:api:GET /v1/catalog', 'warn:perf:over-budget']);
  assert.equal(seen[0].data?.answer, REDACTED);
  configureDebug({ level: 'off', sinks: [] });
  dlog.error('app', 'off');
  assert.equal(seen.length, 3);
});
