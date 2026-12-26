import { useRef } from 'react';
import { confetti } from '../confetti';
import { Scene } from '../Scene';
import { Stamps, useStamps } from '../Stamps';
import { useTexts } from '../useTexts';

const NEED = 9;

/** Soap bubbles with things from shops inside. Every bubble that pops puts a stamp on the card. */
export function Bubbles() {
  const { t } = useTexts();
  const { count, fresh, add } = useStamps(3);
  const card = useRef<HTMLDivElement>(null);
  return (
    <>
      <h2>
        {t.bubbles.first}
        <br />
        {t.bubbles.second}
      </h2>
      <div className="example" ref={card}>
        <p>
          <span>Café Sonne</span>
          <span>
            {count}/{NEED}
          </span>
        </p>
        <div className="stamps" aria-hidden="true">
          <Stamps need={NEED} count={count} fresh={fresh} />
        </div>
      </div>
      <Scene
        picture="/home/heart.webp"
        build={async (host) =>
          (await import('../scenes/bubbles')).bubbles(host, () => {
            if (add(NEED) === NEED) confetti(card.current!);
          })
        }
      />
      <p className="hint">{t.bubbles.hint}</p>
    </>
  );
}
