import { type CSSProperties, useRef, useState } from 'react';
import { Scene } from '../Scene';
import type { ToysScene } from '../scenes/toys';
import type { Shop } from '../shops';
import { useTexts } from '../useTexts';

/** A box of things from shops that can be tapped and tossed around. A tap shows what a card for that shop could say. */
export function Toys() {
  const { lang, t } = useTexts();
  const [shop, setShop] = useState<Shop | null>(null);
  const [turns, setTurns] = useState(0);
  const toys = useRef<ToysScene>(null);
  const title = shop ? shop[lang].kind : t.toys.title;
  const text = shop ? shop[lang].reward : t.toys.hint;
  return (
    <>
      {/* New words come with a new element, so that they flip in. */}
      <div className="say" aria-live="polite">
        <h2 key={title} style={{ color: shop?.color }}>
          {title}
        </h2>
        <p key={text}>{text}</p>
      </div>
      <Scene
        ref={toys}
        picture="/home/cup.webp"
        build={async (host) => (await import('../scenes/toys')).toys(host, setShop)}
      />
      <button
        className="mix"
        aria-label={t.toys.mix}
        style={{ '--turns': turns } as CSSProperties}
        onClick={() => {
          setTurns(turns + 1);
          toys.current?.mix();
        }}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M20 11a8 8 0 1 0-2.3 6.3M20 4v7h-7" />
        </svg>
      </button>
    </>
  );
}
