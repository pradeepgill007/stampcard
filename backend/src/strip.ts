import { BadRequestException, Controller, Get, NotFoundException, Param, Res } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Response } from 'express';
import type { Model } from 'mongoose';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import type { Shop } from './models.js';
import { ObjectIdParam } from './shops.js';
import { ASSETS, H, ICON_KEYS, templateByKey, W } from './templates.js';

/**
 * The stamp strip: the master card's photo or pattern with every slot drawn on it.
 * One PNG serves the web card, the owner app and the Google Wallet hero image.
 */
const PAD = 16;
const MAX_SLOT = 120;

export type StripInput = {
  template: string;
  color: string;
  slots: number;
  stamps: number;
  stampShape: 'circle' | 'rounded' | 'square';
  stampIcon: string;
  rewardIcon: string;
  logo?: Buffer; // drawn on the stamps instead of stampIcon
};

/** Top-left of each slot. Max 6 per row, rows evened out (10 → 5+5), short last row centred. */
export function slotLayout(slots: number) {
  const cols = Math.ceil(slots / Math.ceil(slots / 6));
  const rows = Math.ceil(slots / cols);
  const span = (n: number) => n + 0.25 * (n - 1); // n slots + gaps, in slot sizes
  const size = Math.floor(Math.min((W - 2 * PAD) / span(cols), (H - 2 * PAD) / span(rows), MAX_SLOT));
  const gap = Math.round(size * 0.25);
  const top = Math.round((H - rows * size - (rows - 1) * gap) / 2);
  const positions = Array.from({ length: slots }, (_, i) => {
    const r = Math.floor(i / cols);
    const inRow = Math.min(cols, slots - r * cols);
    const left = Math.round((W - inRow * size - (inRow - 1) * gap) / 2);
    return { x: left + (i % cols) * (size + gap), y: top + r * (size + gap) };
  });
  return { size, positions };
}

const icons = new Map<string, Promise<Buffer>>();
function icon(key: string, px: number) {
  const id = `${key}@${px}`;
  if (!icons.has(id)) {
    const p = sharp(fileURLToPath(new URL(`stamps/${key}.png`, ASSETS))).resize(px, px).png().toBuffer();
    p.catch(() => icons.delete(id)); // a failed load is retried next time
    icons.set(id, p);
  }
  return icons.get(id)!;
}

/** The whole logo in a transparent square; undefined if the upload is broken. */
const fitLogo = (logo: Buffer, side: number) =>
  sharp(logo)
    .resize(side, side, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer()
    .catch(() => undefined);

function background(i: StripInput) {
  const t = templateByKey(i.template);
  if (t?.photo) return sharp(fileURLToPath(new URL(`strips/${t.photo}`, ASSETS))).resize(W, H, { fit: 'cover' });
  if (t?.pattern) return sharp(Buffer.from(t.pattern(i.color)));
  return sharp({ create: { width: W, height: H, channels: 4, background: i.color } });
}

export async function renderStrip(i: StripInput): Promise<Buffer> {
  const valid = (k: string) => (ICON_KEYS.has(k) ? k : '');
  const stampIcon = valid(i.stampIcon);
  const rewardIcon = valid(i.rewardIcon) || 'gift';
  const needed = i.slots - 1;
  const stamps = Math.max(0, Math.min(i.stamps, needed));
  const { size, positions } = slotLayout(i.slots);
  const px = Math.round(size * 0.65);
  const logo = i.logo && (await fitLogo(i.logo, px));
  const rx = { circle: size / 2, rounded: size * 0.25, square: 0 }[i.stampShape] ?? size / 2;

  const shapes = positions.map(({ x, y }, n) => {
    const reward = n === needed;
    const filled = reward ? stamps >= needed : n < stamps;
    const fill = filled ? 'rgba(255,255,255,0.94)' : 'rgba(255,255,255,0.55)';
    const ring = reward ? `stroke="${i.color}" stroke-width="4" stroke-dasharray="10 7"` : '';
    // No logo or stamp icon: a brand-colour dot marks the stamp, visible on any background.
    const dot = filled && !reward && !logo && !stampIcon
      ? `<circle cx="${x + size / 2}" cy="${y + size / 2}" r="${size * 0.28}" fill="${i.color}"/>`
      : '';
    // inset by 2 so the reward ring's stroke stays inside the slot
    return `<rect x="${x + 2}" y="${y + 2}" width="${size - 4}" height="${size - 4}" rx="${Math.max(0, rx - 2)}" fill="${fill}" ${ring}/>${dot}`;
  });
  const overlay =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">` +
    '<defs><filter id="s" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="3" stdDeviation="4" flood-opacity="0.25"/></filter></defs>' +
    `<g filter="url(#s)">${shapes.join('')}</g></svg>`;

  const off = Math.round((size - px) / 2);
  const marks = await Promise.all(
    positions.flatMap(({ x, y }, n) => {
      const reward = n === needed;
      if (logo && !reward && n < stamps) return [Promise.resolve({ input: logo, left: x + off, top: y + off })];
      const key = reward ? rewardIcon : n < stamps ? stampIcon : '';
      return key ? [icon(key, px).then((input) => ({ input, left: x + off, top: y + off }))] : [];
    }),
  );

  return background(i)
    .composite([{ input: Buffer.from(overlay) }, ...marks])
    .png({ palette: true, quality: 90, effort: 7 })
    .toBuffer();
}

// ponytail: in-memory cache, cleared wholesale when full; per-entry LRU if memory ever matters.
const cache = new Map<string, Buffer>();
async function cached(key: string, render: () => Promise<Buffer>) {
  let png = cache.get(key);
  if (!png) {
    png = await render();
    if (cache.size >= 500) cache.clear();
    cache.set(key, png);
  }
  return png;
}

/**
 * Home-screen icon: the shop's logo on white (iOS wants it opaque), or, without
 * a logo, the shop's stamp icon on its brand colour. No text, so no fonts needed.
 */
export async function renderAppIcon(px: number, shop: { color: string; stampIcon?: string | null }, logo?: Buffer) {
  let bg = '#ffffff';
  let art: Buffer | undefined;
  if (logo) {
    const side = Math.round(px * 0.8);
    art = await fitLogo(logo, side); // broken upload: fall back to the colour tile
  }
  if (!art) {
    bg = shop.color;
    art = await icon(ICON_KEYS.has(shop.stampIcon ?? '') ? shop.stampIcon! : 'gift', Math.round(px * 0.6));
  }
  const tile = await sharp({ create: { width: px, height: px, channels: 3, background: bg } })
    .composite([{ input: art, gravity: 'center' }])
    .png()
    .toBuffer();
  return sharp(tile).removeAlpha().png().toBuffer(); // composite adds alpha back; iOS blackens it
}

const ICON_FILE = /^(180|192|512)\.png$/; // 180: iPhone, 192/512: Android

const FILE = /^(-?\d{1,6})\.png$/;
const send = (res: Response, png: Buffer, maxAge = 86400) =>
  res.type('image/png').set('Cache-Control', `public, max-age=${maxAge}`).send(png);

@Controller()
export class StripController {
  constructor(@InjectModel('Shop') private shops: Model<Shop>) {}

  /** `?v=` (shop.updatedAt) in the URL busts caches after a design change. */
  @Get('shops/:id/strip/:file')
  async shopStrip(
    @Param('id', { schema: ObjectIdParam }) id: string,
    @Param('file') file: string,
    @Res() res: Response,
  ) {
    const m = FILE.exec(file);
    if (!m) throw new BadRequestException();
    const shop = await this.shops.findById(id, { logo: 0, ownerPasswordHash: 0 });
    if (!shop) throw new NotFoundException();
    // Keyed by the shop's version, not the request's ?v=, so a random v can't force renders.
    const stamps = Math.max(0, Math.min(Number(m[1]), shop.slots - 1));
    const key = `${id}:${shop.updatedAt.getTime()}:${stamps}`;
    send(res, await cached(key, async () => renderStrip({
      template: shop.template ?? '',
      color: shop.color,
      slots: shop.slots,
      stamps,
      stampShape: shop.stampShape ?? 'circle',
      stampIcon: shop.stampIcon ?? '',
      rewardIcon: shop.rewardIcon ?? '',
      // read only when drawing: up to 200 KB
      logo: shop.logoStamp ? ((await this.shops.findById(id, { logo: 1 }))?.logo?.data ?? undefined) : undefined,
    })));
  }

  /** Home-screen icon. `?v=` (shop.updatedAt) busts caches after a logo change. */
  @Get('shops/:id/icon/:file')
  async appIcon(
    @Param('id', { schema: ObjectIdParam }) id: string,
    @Param('file') file: string,
    @Res() res: Response,
  ) {
    const m = ICON_FILE.exec(file);
    if (!m) throw new BadRequestException();
    const shop = await this.shops.findById(id, { color: 1, stampIcon: 1, logo: 1, updatedAt: 1 });
    if (!shop) throw new NotFoundException();
    const px = Number(m[1]);
    send(res, await cached(`${id}:${shop.updatedAt.getTime()}:icon${px}`, () =>
      renderAppIcon(px, shop, shop.logo?.data ?? undefined)));
  }

  /**
   * Web-app manifest for a shop's card pages: "Add to Home Screen" gets the shop's
   * name and logo. No start_url: the icon opens the page it was added from, the customer's card.
   */
  @Get('shops/:id/manifest.webmanifest')
  async manifest(@Param('id', { schema: ObjectIdParam }) id: string, @Res() res: Response) {
    const shop = await this.shops.findById(id, { name: 1, color: 1, updatedAt: 1 });
    if (!shop) throw new NotFoundException();
    const v = shop.updatedAt.getTime();
    res.type('application/manifest+json').set('Cache-Control', 'public, max-age=300').send(JSON.stringify({
      name: shop.name,
      short_name: shop.name,
      display: 'standalone',
      background_color: '#fafafa',
      theme_color: shop.color,
      icons: [192, 512].map((s) => ({ src: `/api/shops/${id}/icon/${s}.png?v=${v}`, sizes: `${s}x${s}`, type: 'image/png' })),
    }));
  }

  /** Sample for the admin gallery: template defaults, 6 of 9 stamps. */
  @Get('templates/:key/strip.png')
  async templateStrip(@Param('key') key: string, @Res() res: Response) {
    const t = templateByKey(key);
    if (!t) throw new NotFoundException();
    send(res, await cached(`template:${key}`, () =>
      renderStrip({ template: key, slots: 10, stamps: 6, stampShape: 'circle', ...t.defaults })), 300); // unversioned URL
  }
}
