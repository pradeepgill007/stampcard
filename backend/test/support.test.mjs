import assert from 'node:assert/strict';
import { test } from 'node:test';
import { temporaryPassword } from '../test-dist/auth.js';
import { findBurst } from '../test-dist/bursts.js';

const at = (...minutes) => minutes.map((m) => new Date(m * 60_000));

test('4 stamps within 10 minutes are unusual', () => {
  assert.equal(findBurst(at(0, 2, 4)), null);
  assert.equal(findBurst(at(0, 5, 10, 15, 20)), null); // spread out
  assert.deepEqual(findBurst(at(0, 100, 101, 102, 103)), { count: 4, at: at(103)[0] });
  assert.equal(findBurst(at(0, 1, 2, 3, 4, 500, 501, 502, 503)).count, 5); // the biggest one
  assert.equal(findBurst([]), null);
});

test('temporary passwords are long enough to log in with and differ', () => {
  const all = new Set(Array.from({ length: 50 }, temporaryPassword));
  assert.equal(all.size, 50);
  for (const p of all) assert.match(p, /^[a-z2-9]{10}$/);
});
