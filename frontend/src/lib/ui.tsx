'use client';

import Link from 'next/link';
import { useT } from './i18n';
import type { Shop } from './types';

export function ShopHeader({ shop }: { shop: Shop }) {
  return (
    <div className="flex items-center justify-center gap-3">
      {shop.hasLogo && (
        // eslint-disable-next-line @next/next/no-img-element -- served by our API
        <img src={`/api/shops/${shop.id}/logo`} alt="" className="max-h-16" />
      )}
      <h1 className="text-2xl font-semibold" style={{ color: shop.color }}>
        {shop.name}
      </h1>
    </div>
  );
}

/** Icon keys are stored on the shop; emojis live only here. */
export const ICON_GROUPS: Record<string, Record<string, string>> = {
  drinks: { coffee: '☕', tea: '🍵', 'bubble-tea': '🧋', juice: '🧃', beer: '🍺', wine: '🍷', cocktail: '🍹' },
  bakery: { croissant: '🥐', bread: '🍞', cupcake: '🧁', cake: '🍰', donut: '🍩', cookie: '🍪', 'ice-cream': '🍦' },
  meals: { pizza: '🍕', burger: '🍔', taco: '🌮', sushi: '🍣', noodles: '🍜', salad: '🥗', kebab: '🥙' },
  beauty: { nails: '💅', scissors: '✂️', lipstick: '💄', haircut: '💇', massage: '💆', barber: '💈' },
  shopping: { bag: '🛍️', shirt: '👕', shoe: '👟', flower: '🌸', book: '📚', gift: '🎁' },
  fitness: { muscle: '💪', yoga: '🧘', bike: '🚴', run: '🏃', swim: '🏊' },
  services: { car: '🚗', wash: '🧼', wrench: '🔧', paw: '🐾', laundry: '👔' },
  fun: { star: '⭐', heart: '❤️', game: '🎮', movie: '🎬', music: '🎵', trophy: '🏆', party: '🎉' },
};
const ICONS: Record<string, string> = Object.assign({}, ...Object.values(ICON_GROUPS));

/** The last slot is the reward, so the reward unlocks one stamp before the card is full. */
export const stampsNeeded = (shop: Shop) => shop.slots - 1;

const SHAPE = { circle: 'rounded-full', rounded: 'rounded-lg', square: 'rounded-none' };

export function StampGrid({ stamps, shop }: { stamps: number; shop: Shop }) {
  // Max 6 per row; spread evenly over the rows needed (10 → 5+5, 7 → 4+3).
  const cols = Math.ceil(shop.slots / Math.ceil(shop.slots / 6));
  // cqi = % of the grid's width (it's a size container), so the icon tracks the stamp.
  const size = `((100cqi - ${cols - 1} * 0.5rem) / ${cols})`;
  return (
    <div
      className="flex flex-wrap justify-center gap-2"
      style={{ containerType: 'inline-size' }}
      role="img"
      aria-label={`${Math.min(stamps, stampsNeeded(shop))} / ${stampsNeeded(shop)}`}
    >
      {Array.from({ length: shop.slots }, (_, i) => {
        const isReward = i === shop.slots - 1;
        // The reward slot fills once every stamp is earned; it always shows its icon.
        const filled = isReward ? stamps >= stampsNeeded(shop) : i < stamps;
        const icon = isReward
          ? (ICONS[shop.rewardIcon] ?? '🎁')
          : filled
            ? ICONS[shop.stampIcon]
            : undefined;
        return (
          <span
            key={i}
            className={`flex aspect-square items-center justify-center border-2 ${SHAPE[shop.stampShape] ?? SHAPE.circle}`}
            style={{
              width: `calc${size}`,
              fontSize: `calc(${size} * 0.55)`,
              borderColor: shop.color,
              background: filled ? shop.color : 'transparent',
            }}
          >
            {icon}
          </span>
        );
      })}
    </div>
  );
}

export function LegalFooter() {
  const t = useT();
  return (
    <footer className="mt-auto flex justify-center gap-4 p-4 text-sm text-zinc-600">
      <Link href="/impressum" className="link">{t('impressum')}</Link>
      <Link href="/datenschutz" className="link">{t('privacy')}</Link>
    </footer>
  );
}
