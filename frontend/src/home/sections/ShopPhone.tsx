import { type CSSProperties, type MouseEvent, useEffect, useRef, useState } from 'react';
import { confetti } from '../confetti';
import { tilt } from '../motion';
import { Picture } from '../Picture';
import { type Shop, SHOPS } from '../shops';
import { Stamps, useStamps } from '../Stamps';
import { useTexts } from '../useTexts';

/** A phone with a shop behind every app. A tap opens the shop's card, and a tap on the card stamps it. */
export function ShopPhone() {
  const { lang, t } = useTexts();
  const [shop, setShop] = useState<Shop>(SHOPS[0]);
  const [open, setOpen] = useState(false);
  /** The point that the card grows from: the app that was tapped. */
  const [origin, setOrigin] = useState('50% 50%');
  const { count, fresh, add, set } = useStamps(0);
  const phone = useRef<HTMLDivElement>(null);

  useEffect(() => tilt(phone.current!, { max: 7, lean: 9 }), []);

  function openShop(next: Shop, e: MouseEvent<HTMLButtonElement>) {
    const box = phone.current!.getBoundingClientRect();
    const app = e.currentTarget.getBoundingClientRect();
    const x = (app.left + app.width / 2 - box.left) / box.width;
    const y = (app.top + app.height / 2 - box.top) / box.height;
    setOrigin(`${(x * 100).toFixed(1)}% ${(y * 100).toFixed(1)}%`);
    setShop(next);
    set(next.need - 2);
    setOpen(true);
  }

  return (
    <>
      <h2>{t.shopPhone.title}</h2>
      <div className="device" ref={phone}>
        <span className="clock" aria-hidden="true">
          10:24
        </span>
        <div className="apps" inert={open}>
          {SHOPS.map((s) => (
            <button key={s.name} style={{ '--tint': s.tint } as CSSProperties} onClick={(e) => openShop(s, e)}>
              <span>
                <Picture src={s.picture} />
              </span>
              {s[lang].kind}
            </button>
          ))}
        </div>
        <div
          className={`app${open ? ' open' : ''}`}
          inert={!open}
          style={{ '--tint': shop.tint, '--on': shop.color, transformOrigin: origin } as CSSProperties}
        >
          <b>{shop.name}</b>
          <Picture src={shop.picture} />
          <button
            className="stampbox"
            onClick={(e) => {
              if (add(shop.need) === shop.need) confetti(e.currentTarget);
            }}
          >
            <span className="stamps" role="img" aria-label={`${count}/${shop.need}`}>
              <Stamps need={shop.need} count={count} fresh={fresh} picture={shop.stamp} />
            </span>
            <small>{t.tapToStamp}</small>
          </button>
          <p>{shop[lang].reward}</p>
          <button className="back" aria-label={t.shopPhone.back} onClick={() => setOpen(false)} />
        </div>
      </div>
      <small>{t.examples}</small>
    </>
  );
}
