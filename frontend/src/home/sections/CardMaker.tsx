import { type CSSProperties, useEffect, useId, useRef, useState } from 'react';
import { fill } from '@/lib/i18n';
import { confetti } from '../confetti';
import { tilt } from '../motion';
import { Picture } from '../Picture';
import { SHOPS } from '../shops';
import { GiftIcon, Stamps, useStamps } from '../Stamps';
import { useTexts } from '../useTexts';

const FEWEST = 4;
const MOST = 13;

/** A workbench where owners try out a card of their own: name, color, stamp and how many stamps it takes. */
export function CardMaker() {
  const { lang, t } = useTexts();
  const [name, setName] = useState('');
  const [color, setColor] = useState<string>(SHOPS[0].color);
  const [stamp, setStamp] = useState<string>(SHOPS[0].stamp);
  const [need, setNeed] = useState(9);
  const { count, fresh, add, set } = useStamps(3);
  /** How often the card was turned over. It turns once for every new color or stamp. */
  const [turns, setTurns] = useState(0);
  const [turning, setTurning] = useState(false);
  const card = useRef<HTMLDivElement>(null);
  const nameId = useId();

  useEffect(() => tilt(card.current!, { max: 16, lean: 8 }), []);

  function turnOver() {
    setTurns(turns + 1);
    setTurning(true);
  }
  function changeNeed(by: number) {
    const next = Math.min(MOST, Math.max(FEWEST, need + by));
    setNeed(next);
    set(Math.min(count, next - 1));
  }

  return (
    <>
      <h2>{t.maker.title}</h2>
      <div className="bench">
        <div className="stand">
          <div
            ref={card}
            className={`own${turning ? ' turning' : ''}`}
            style={{ '--color': color, '--turn': `${turns * 360}deg` } as CSSProperties}
            onTransitionEnd={(e) => {
              if (e.target === e.currentTarget) setTurning(false);
            }}
          >
            <div className="front">
              <b>{name.trim() || t.maker.sampleName}</b>
              <button
                className={`stamps${need > 9 ? ' many' : ''}`}
                aria-label={`${t.tapToStamp}, ${count}/${need}`}
                onClick={() => {
                  if (add(need) === need) confetti(card.current!);
                }}
              >
                <Stamps need={need} count={count} fresh={fresh} picture={stamp} />
              </button>
              <span role="status">{count < need ? fill(t.maker.left, { n: need - count }) : t.maker.full}</span>
            </div>
            <div className="rear" aria-hidden="true">
              <GiftIcon color="#fde047" />
            </div>
          </div>
        </div>
        <div className="tools">
          <div>
            <label htmlFor={nameId}>{t.maker.name}</label>
            <input
              id={nameId}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t.maker.sampleName}
              maxLength={22}
              autoComplete="off"
              enterKeyHint="done"
            />
          </div>
          <div role="group" aria-label={t.maker.color}>
            <p>{t.maker.color}</p>
            <div className="colors">
              {SHOPS.map((shop, i) => (
                <button
                  key={shop.color}
                  aria-label={t.maker.colors[i]}
                  aria-pressed={shop.color === color}
                  style={{ '--color': shop.color } as CSSProperties}
                  onClick={() => {
                    setColor(shop.color);
                    turnOver();
                  }}
                />
              ))}
            </div>
          </div>
          <div role="group" aria-label={t.maker.stamp}>
            <p>{t.maker.stamp}</p>
            <div className="pictures">
              {SHOPS.map((shop) => (
                <button
                  key={shop.stamp}
                  aria-label={shop[lang].kind}
                  aria-pressed={shop.stamp === stamp}
                  style={{ '--tint': shop.tint } as CSSProperties}
                  onClick={() => {
                    setStamp(shop.stamp);
                    turnOver();
                  }}
                >
                  <Picture src={shop.picture} />
                </button>
              ))}
            </div>
          </div>
          <div role="group" aria-label={t.maker.goal}>
            <p>{t.maker.goal}</p>
            <div className="number">
              <button aria-label={t.maker.fewer} onClick={() => changeNeed(-1)}>
                −
              </button>
              <output>{need}</output>
              <button aria-label={t.maker.more} onClick={() => changeNeed(1)}>
                +
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
