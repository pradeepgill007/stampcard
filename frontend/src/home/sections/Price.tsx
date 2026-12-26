import { useEffect, useRef } from 'react';
import { tilt } from '../motion';
import { useTexts } from '../useTexts';

export function Price() {
  const { t } = useTexts();
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => tilt(card.current!, { max: 13, lean: 9 }), []);
  return (
    <>
      <h2>{t.price.title}</h2>
      <div className="gold" ref={card}>
        <span className="chip" />
        <p className="amount">{t.price.amount}</p>
        <p className="per">{t.price.per}</p>
      </div>
      <p className="free">{t.price.free}</p>
      <ul>
        {t.price.includes.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </>
  );
}
