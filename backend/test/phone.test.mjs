import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normalizePhone } from '../test-dist/phone.js';

test('every way to write a German number gives the same result', () => {
  for (const n of [
    '0151 00000001',
    '151 00000001',
    '(0151) 000-00001',
    '+49 151 00000001',
    '+49 0151 00000001',
    '+49 (0)151 00000001',
    '+49(0)151/00000001',
    '0049 151 00000001',
    '0049 (0) 151 00000001',
  ]) {
    assert.equal(normalizePhone(n), '+4915100000001', n);
  }
});

test('other countries: (0) is dropped, a real leading 0 stays', () => {
  assert.equal(normalizePhone('+43 (0)660 1234567'), '+436601234567');
  assert.equal(normalizePhone('+39 06 12345678'), '+390612345678'); // Italy keeps its 0
});

test('not a phone number', () => {
  for (const n of ['', '12', 'abc', '+49 (0)'])
    assert.equal(normalizePhone(n), null, n);
});
