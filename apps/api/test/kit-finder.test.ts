import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { KitFinderController } from '../src/kit-finder.js';

const bundled = new URL('../../../../design-lab/shared/src/storefront/kit-finder-v0.json', import.meta.url);

test('kit finder serves the same definition the app bundles', () => {
  const served = new KitFinderController().definition();
  assert.deepEqual(JSON.parse(JSON.stringify(served)), JSON.parse(readFileSync(bundled, 'utf8')));
});

test('kit finder definition is self-consistent', () => {
  const d = new KitFinderController().definition();
  const keys = new Set<string>(d.targets.map((t) => t.key));
  const questions = new Set<string>(d.questions.map((q) => q.id));
  assert.equal(d.schema, 1);
  assert(keys.has(d.fallback));
  for (const r of d.rules) {
    for (const c of r.when) assert(questions.has(c.q), `unknown question ${c.q}`);
    for (const k of Object.keys(r.add)) assert(keys.has(k), `unknown target ${k}`);
  }
  // Intimate Health is couples-only (owner decision, 10 Dec 2026).
  assert.equal(d.targets.find((t) => t.key === 'intimate-health')?.option, 'couples');
});
