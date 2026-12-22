import { Controller, Get } from '@nestjs/common';
import { readdirSync } from 'node:fs';

/** Master cards: a look (strip, colours, font) plus starting values for the shop form. */
export type Look = { body: string; ink: string; muted: string; font: string };
export type Template = Look & {
  key: string;
  name: { de: string; en: string };
  photo?: string; // file in assets/strips/
  pattern?: (color: string) => string; // W×H SVG; color = the shop's brand colour
  defaults: { color: string; stampIcon: string; rewardIcon: string };
};

export const ASSETS = new URL('../assets/', import.meta.url);

export const ICON_KEYS = new Set(
  readdirSync(new URL('stamps/', ASSETS))
    .filter((f) => f.endsWith('.png'))
    .map((f) => f.slice(0, -4)),
);

/** Stamp strip size (also the Google Wallet hero image). */
export const W = 1032;
export const H = 470;

/** Cache-buster for strip URLs: changes when the shop's design or the strip size changes. */
export const stripVersion = (shop: { updatedAt?: Date | null }) => `${shop.updatedAt?.getTime() ?? 0}-${H}`;
/** A full-size SVG: `bg` fill plus a repeating tile. */
const tiled = (bg: string, size: number, tile: string, transform = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">` +
  `<defs><pattern id="p" width="${size}" height="${size}" patternUnits="userSpaceOnUse" patternTransform="${transform}">${tile}</pattern></defs>` +
  `<rect width="100%" height="100%" fill="${bg}"/><rect width="100%" height="100%" fill="url(#p)"/></svg>`;
const dots = (bg: string, dot: string, size = 44, r = 9) =>
  tiled(bg, size, `<circle cx="${size / 4}" cy="${size / 4}" r="${r}" fill="${dot}"/><circle cx="${(size * 3) / 4}" cy="${(size * 3) / 4}" r="${r}" fill="${dot}"/>`);

const t = (
  key: string,
  de: string,
  en: string,
  [body, ink, muted, color]: string[],
  font: string,
  stampIcon: string,
  art: { photo?: string; pattern?: (c: string) => string },
): Template => ({
  key,
  name: { de, en },
  body,
  ink,
  muted,
  font,
  defaults: { color, stampIcon, rewardIcon: 'gift' },
  ...art,
});

export const TEMPLATES: Template[] = [
  t('cafe', 'Café', 'Café', ['#fbf6f0', '#3b2a20', '#7a6152', '#6f4a33'], 'baloo', 'coffee', { photo: 'cafe.jpg' }),
  t('pizza', 'Pizzeria', 'Pizzeria', ['#fff8f0', '#3a1512', '#8a4a3f', '#c0322a'], 'alfa', 'pizza', { photo: 'pizza.jpg' }),
  t('bakery', 'Bäckerei', 'Bakery', ['#fdf5e8', '#5a381c', '#86634a', '#c4702b'], 'pacifico', 'croissant', { photo: 'bakery.jpg' }),
  t('wine', 'Weinbar', 'Wine bar', ['#2a1418', '#f6e9e4', '#cfaeb0', '#8f2a3c'], 'baloo', 'wine', { photo: 'wine.jpg' }),
  t('flowers', 'Blumenladen', 'Flower shop', ['#fdf3f4', '#4a2a39', '#86606e', '#c75b7a'], 'baloo', 'bouquet', { photo: 'flowers.jpg' }),
  t('sushi', 'Sushi', 'Sushi', ['#16181d', '#f2efe8', '#a8a69f', '#d9472b'], 'baloo', 'sushi', { photo: 'sushi.jpg' }),
  t('steak', 'Restaurant / Steakhaus', 'Restaurant / Steakhouse', ['#1d1915', '#f3ece2', '#b4a794', '#b8873b'], 'oswald', 'meat', { photo: 'steak.jpg' }),
  t('cocktail', 'Cocktailbar', 'Cocktail bar', ['#1a1530', '#f1ecff', '#b3a9d6', '#d4a83a'], 'baloo', 'cocktail', { photo: 'cocktail.jpg' }),
  t('barber', 'Friseur / Barber', 'Barber', ['#f4f1ea', '#1b2230', '#5c6371', '#1f4e8c'], 'oswald', 'barber', {
    pattern: (c) =>
      tiled('#f2efe8', 112, `<rect width="28" height="112" fill="#b8322a"/><rect x="56" width="28" height="112" fill="${c}"/>`, 'rotate(45)'),
  }),
  t('nails', 'Nagelstudio', 'Nail salon', ['#fff6f8', '#4a2133', '#8d5f72', '#d6457a'], 'baloo', 'nails', {
    pattern: (c) => dots(c, 'rgba(255,255,255,0.35)'),
  }),
  t('juice', 'Saftbar', 'Juice bar', ['#f4fbe9', '#21402a', '#557a5d', '#ef7a2e'], 'baloo', 'juice', {
    pattern: (c) =>
      tiled(c, 40, '<path d="M20 12v16M12 20h16" stroke="rgba(255,255,255,0.4)" stroke-width="4" stroke-linecap="round"/>'),
  }),
  t('icecream', 'Eisdiele', 'Ice cream', ['#fffaf3', '#4a2f3b', '#8a6b78', '#f08aa8'], 'fredoka', 'ice-cream', {
    pattern: (c) =>
      tiled(c, 60,
        '<rect x="8" y="10" width="14" height="5" rx="2.5" fill="#ffd166" transform="rotate(30 15 12)"/>' +
        '<rect x="36" y="34" width="14" height="5" rx="2.5" fill="#9ad8e8" transform="rotate(-25 43 36)"/>' +
        '<rect x="34" y="6" width="14" height="5" rx="2.5" fill="#ffffff" transform="rotate(70 41 8)"/>' +
        '<rect x="6" y="40" width="14" height="5" rx="2.5" fill="#b8e986" transform="rotate(-60 13 42)"/>'),
  }),
  t('yoga', 'Yoga / Wellness', 'Yoga / Wellness', ['#f6f4fb', '#2f2a4a', '#6d6890', '#7c6bc4'], 'baloo', 'lotus', {
    pattern: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="${c}"/>` +
      '<circle cx="180" cy="380" r="200" fill="rgba(255,255,255,0.22)"/><circle cx="760" cy="420" r="300" fill="rgba(255,255,255,0.16)"/>' +
      '<circle cx="980" cy="20" r="140" fill="rgba(255,255,255,0.14)"/></svg>',
  }),
  t('bubble', 'Bubble Tea', 'Bubble tea', ['#fbf7ef', '#3b2b1f', '#7d6a58', '#3aa88f'], 'fredoka', 'bubble-tea', {
    pattern: (c) => dots(c, 'rgba(59,43,31,0.35)', 40, 7),
  }),
  t('dessert', 'Desserts / Shakes', 'Desserts / Shakes', ['#fff7fb', '#3d2340', '#83607f', '#8e4fb5'], 'baloo', 'donut', {
    pattern: (c) => dots(c, 'rgba(255,244,184,0.55)', 48, 10),
  }),
  t('pets', 'Hundesalon', 'Pet groomer', ['#f3f8fb', '#1f3443', '#5b7384', '#2f7fb5'], 'fredoka', 'paw', {
    pattern: (c) => dots(c, 'rgba(255,255,255,0.3)', 36, 6),
  }),
];

export const templateByKey = (key: string) => TEMPLATES.find((x) => x.key === key);

const PLAIN: Look = { body: '#ffffff', ink: '#18181b', muted: '#52525b', font: '' };
export function lookOf(shop: { template?: string | null }): Look {
  const x = templateByKey(shop.template ?? '');
  return x ? { body: x.body, ink: x.ink, muted: x.muted, font: x.font } : PLAIN;
}

@Controller('templates')
export class TemplatesController {
  @Get()
  list() {
    return TEMPLATES.map(({ key, name, body, ink, muted, font, defaults }) => ({
      key, name, body, ink, muted, font, defaults,
    }));
  }
}
