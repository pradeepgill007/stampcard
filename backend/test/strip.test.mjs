import assert from 'node:assert/strict';
import { test } from 'node:test';
import sharp from 'sharp';
import { renderStrip, slotLayout } from '../test-dist/strip.js';

const base = { template: 'cafe', color: '#6f4a33', slots: 10, stamps: 3, stampShape: 'circle', stampIcon: 'coffee', rewardIcon: 'gift' };
const rows = (l) => new Set(l.positions.map((p) => p.y)).size;

test('10 slots: two rows of five', () => {
  const l = slotLayout(10);
  assert.equal(l.positions.length, 10);
  assert.equal(rows(l), 2);
});

test('18 slots fit inside the strip', () => {
  const l = slotLayout(18);
  assert.equal(rows(l), 3);
  const ys = l.positions.map((p) => p.y);
  const xs = l.positions.map((p) => p.x);
  assert.ok(Math.min(...ys) >= 16 && Math.max(...ys) + l.size <= 470 - 16);
  assert.ok(Math.min(...xs) >= 16 && Math.max(...xs) + l.size <= 1032 - 16);
});

test('renders a 1032×470 PNG', async () => {
  const m = await sharp(await renderStrip(base)).metadata();
  assert.deepEqual([m.width, m.height, m.format], [1032, 470, 'png']);
});

test('a stamp changes slot 0', async () => {
  const { size, positions } = slotLayout(10);
  const px = async (stamps) => {
    const c = Math.round(size / 2);
    const area = { left: positions[0].x + c - Math.round(size * 0.4), top: positions[0].y + c, width: 1, height: 1 };
    return sharp(await renderStrip({ ...base, template: '', stampIcon: '', stamps })).extract(area).raw().toBuffer();
  };
  assert.notDeepEqual(await px(0), await px(1));
});

test('no icon or unknown icon still renders', async () => {
  await renderStrip({ ...base, stampIcon: '', stamps: 1 });
  await renderStrip({ ...base, stampIcon: 'nope', rewardIcon: 'nope', stamps: 1 });
});

test('the logo replaces the stamp icon on collected stamps only; a broken one falls back', async () => {
  const logo = await sharp({ create: { width: 40, height: 20, channels: 3, background: '#ff0000' } }).png().toBuffer();
  const { size, positions } = slotLayout(10);
  const centre = async (png, n) => {
    const { x, y } = positions[n];
    const area = { left: x + Math.round(size / 2), top: y + Math.round(size / 2), width: 1, height: 1 };
    return [...(await sharp(png).removeAlpha().extract(area).raw().toBuffer())];
  };
  const isRed = ([r, g, b]) => r > 200 && g < 60 && b < 60;
  const png = await renderStrip({ ...base, template: '', logo });
  assert.ok(isRed(await centre(png, 0)));
  assert.ok(!isRed(await centre(png, 3))); // empty slot
  assert.ok(!isRed(await centre(png, 9))); // reward slot
  const broken = await renderStrip({ ...base, logo: Buffer.from('nope') });
  assert.ok(broken.equals(await renderStrip(base)));
});

test('stamps beyond the card are clamped', async () => {
  const a = await renderStrip({ ...base, stamps: 50 });
  const b = await renderStrip({ ...base, stamps: 9 });
  assert.ok(a.equals(b));
});

test('every template renders', async () => {
  const { TEMPLATES } = await import('../test-dist/templates.js');
  for (const t of TEMPLATES) await renderStrip({ ...base, template: t.key });
});
