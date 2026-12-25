import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatCardNumber, newCardNumber, parseCardNumber } from '../test-dist/card-number.js';
import { JoinBody } from '../test-dist/cards.js';

const ok = (body) => JoinBody.safeParse({ lang: 'de', ...body }).success;

test('join without any details', () => {
  assert.ok(ok({}));
  assert.equal(JoinBody.parse({ lang: 'de' }).optIn, false); // no offers without consent
});

test('create account: email or phone, name optional', () => {
  assert.ok(ok({ email: 'a@example.com', optIn: true }));
  assert.ok(ok({ phone: '0151 00000001', name: '', optIn: true }));
  assert.ok(ok({ phone: '0151 00000001', name: 'Mia', optIn: true }));
});

test('create account still needs a contact and the offers checkbox', () => {
  assert.ok(!ok({ name: 'Mia', optIn: true }));
  assert.ok(!ok({ name: 'Mia' }));
  assert.ok(!ok({ optIn: true }));
  assert.ok(!ok({ email: 'a@example.com' }));
  assert.ok(!ok({ email: 'a@example.com', optIn: false }));
});

test('card numbers', () => {
  for (let i = 0; i < 100; i++) assert.match(newCardNumber(), /^[1-9]\d{5}$/);
  assert.equal(formatCardNumber('482913'), '482 913');
  assert.equal(parseCardNumber(' 482 913 '), '482913');
  for (const s of ['48291', '4829134', '0151 00000001', 'abcdef']) assert.equal(parseCardNumber(s), null, s);
});
