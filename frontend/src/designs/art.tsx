import type { ReactNode } from 'react';
import type { Shop } from '@/lib/types';
import { Arch, IceCream, Wreath } from './pictures';

// The picture on each design's scan screen. Decoration only: hidden from screen readers.
type Art = (props: { shop: Shop }) => ReactNode;

/** Cross-stitch: every letter is one stitch in that thread. */
const THREAD: Record<string, string> = { r: '#c2264b', p: '#f08aa6', g: '#2f7d5b', y: '#e8a21c', b: '#2b62a8' };
const stitches = (rows: string[], dx = 0, dy = 0, size = 10) =>
  Object.keys(THREAD).map((k) => {
    const d = rows
      .flatMap((row, y) =>
        [...row].map((c, x) => {
          if (c !== k) return '';
          const [a, b] = [dx + x * size + 1.6, dy + y * size + 1.6];
          const s = size - 3.2;
          return `M${a} ${b}l${s} ${s}M${a + s} ${b}l${-s} ${s}`;
        }),
      )
      .join('');
    return d && <path key={k} d={d} stroke={THREAD[k]} />;
  });

const SAMPLER = [
  '................r................',
  '...............rrr...............',
  '..............rrprr..............',
  '....y..........rrr..........y....',
  '...yby..........g..........yby...',
  '....y....rr.rr..g..rr.rr....y....',
  '....g...rrprrrr.g.rrrrprr...g....',
  '..g.g.g..rrrrr..g..rrrrr..g.g.g..',
  '...ggg....rrr.g.g.g.rrr....ggg...',
  '....g......r...ggg...r......g....',
  '....ggggggggggggggggggggggggg....',
];
const BORDER = ['r...r...r...r...r...r', '.r.r.r.r.r.r.r.r.r.r.', '..y...y...y...y...y..'];

/** 1 Stickrahmen: an embroidery hoop. */
const Stickrahmen: Art = () => (
  <svg className="hoop" viewBox="0 0 440 470" aria-hidden="true">
    <g transform="translate(0 30)">
      <circle cx="220" cy="226" r="210" fill="rgb(38 8 28 / .35)" />
      <rect x="196" y="-26" width="18" height="38" rx="4" fill="#c58a45" />
      <rect x="226" y="-26" width="18" height="38" rx="4" fill="#c58a45" />
      <rect x="182" y="-16" width="76" height="9" rx="4.5" fill="#d9dde2" />
      <circle cx="262" cy="-11.5" r="9" fill="#eef1f4" stroke="#aab2bb" strokeWidth="2" />
      <circle cx="220" cy="218" r="206" fill="#fbf4e6" />
      <circle cx="220" cy="218" r="203" fill="none" stroke="#d39b57" strokeWidth="17" />
      <circle cx="220" cy="218" r="193" fill="none" stroke="#8f5c26" strokeOpacity=".45" strokeWidth="2" />
      <g fill="none" strokeWidth="2.6" strokeLinecap="round">
        {stitches(SAMPLER, 55, 56)}
        {stitches(BORDER, 115, 350)}
      </g>
    </g>
  </svg>
);

export const art: Record<string, Art> = {
  1: Stickrahmen,
  2: IceCream,
  3: Arch,
  4: Wreath,
};
