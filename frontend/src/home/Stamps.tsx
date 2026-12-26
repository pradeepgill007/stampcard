import { useRef, useState } from 'react';
import { GIFT } from './draw';
import { buzz } from './motion';
import { Picture } from './Picture';

export function GiftIcon({ color = 'currentColor' }: { color?: string }) {
  return (
    <svg viewBox="-1 0.2 33.7 29.5" aria-hidden="true">
      <path d={GIFT} fill={color} />
    </svg>
  );
}

interface Stamped {
  count: number;
  /** The place that was stamped just now. */
  fresh: number | null;
}

/** The places on a stamp card, with the gift at the end. The parent is the grid, with the class `stamps`. */
export function Stamps({
  need,
  count,
  fresh,
  picture,
}: {
  need: number;
  /** Shown on a stamp; a tick without it. */
  picture?: string;
} & Stamped) {
  const full = count >= need;
  return Array.from({ length: need + 1 }, (_, i) => {
    const isGift = i === need;
    const isFresh = fresh !== null && (i === fresh || (isGift && full));
    return (
      <span
        key={i}
        className={`stamp${i < count || full ? ' on' : ''}${isGift ? ' gift' : ''}${isFresh ? ' fresh' : ''}`}
      >
        {isGift ? <GiftIcon /> : picture ? <Picture src={picture} /> : <Tick />}
      </span>
    );
  });
}

const Tick = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M6 12.6l4 4 8-9.2"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** A card to try out: every tap adds a stamp, and the tap after the gift starts a new card. */
export function useStamps(start: number) {
  const [stamps, setStamps] = useState<Stamped>({ count: start, fresh: null });
  // A 3D scene keeps the `add` that it was built with, so that one has to know the newest count too.
  const newest = useRef(stamps);
  const change = (next: Stamped) => {
    newest.current = next;
    setStamps(next);
  };
  return {
    ...stamps,
    /** Gives the new count. */
    add(need: number) {
      const count = newest.current.count >= need ? 0 : newest.current.count + 1;
      change({ count, fresh: count ? count - 1 : null });
      buzz();
      return count;
    },
    set: (count: number) => change({ count, fresh: null }),
  };
}
