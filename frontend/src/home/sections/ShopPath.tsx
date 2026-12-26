import { type CSSProperties, useEffect, useRef } from 'react';
import { follow } from '../motion';
import { Picture } from '../Picture';
import { SHOPS } from '../shops';
import { useTexts } from '../useTexts';

/** A path from shop to shop. It draws itself while the page scrolls, and a pawn walks at its tip. */
export function ShopPath() {
  const { lang, t } = useTexts();
  const way = useRef<HTMLDivElement>(null);
  useEffect(() => walk(way.current!), [lang]);
  return (
    <>
      <h2>{t.path.title}</h2>
      <div className="way" ref={way}>
        {SHOPS.map((shop, i) => (
          <div key={shop.name} className="stop" style={{ '--i': i, '--color': shop.color } as CSSProperties}>
            <span className="dot">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 13l5 5L20 7" stroke="#fff" strokeWidth="4" />
              </svg>
            </span>
            <div className="sign">
              <Picture src={shop.picture} lazy />
              <h3>{shop[lang].kind}</h3>
              <p>{shop[lang].reward}</p>
            </div>
          </div>
        ))}
        <svg className="line" aria-hidden="true">
          <path stroke="#fff" strokeWidth="22" />
          <path stroke="#ffd21f" strokeWidth="12" />
        </svg>
        <svg className="pawn" viewBox="0 0 44 66" aria-hidden="true">
          <path
            fill="#ff5a4d"
            d="M22 1a14 14 0 0 1 9 24.6c1.6 12 4.5 21 9.5 27.4 2 2.5 2 9-1 9.9-7 2.2-28 2.2-35 0-3-1-3-7.4-1-9.9 5-6.4 7.9-15.4 9.5-27.4A14 14 0 0 1 22 1z"
          />
          <ellipse cx="17" cy="10" rx="4.5" ry="3.5" fill="#fff" opacity=".55" />
        </svg>
      </div>
      <small>{t.examples}</small>
    </>
  );
}

const STEPS = 200;

/** Lays the path through the dots of the stops and lets the pawn follow the page. */
function walk(way: HTMLElement) {
  const stops = [...way.querySelectorAll('.stop')];
  const [edge, line] = way.querySelectorAll<SVGPathElement>('.line path');
  const pawn = way.querySelector<SVGElement>('.pawn')!;
  let length = 0;
  /** How far along the path every stop is, from 0 to 1. */
  let marks: number[] = [];

  const move = (box: DOMRect) => {
    if (!length) return;
    const done = Math.min(1, Math.max(0, (innerHeight * 0.66 - box.top) / box.height));
    const { x, y } = line.getPointAtLength(done * length);
    const hop = Math.abs(Math.sin(done * 46)) * 9;
    line.style.strokeDashoffset = String(length * (1 - done));
    pawn.style.transform = `translate(${x}px, ${y - hop}px)`;
    stops.forEach((stop, i) => stop.toggleAttribute('data-reached', done >= marks[i] - 0.03));
  };

  const lay = () => {
    const from = way.getBoundingClientRect();
    const dots = stops.map((stop) => {
      const box = stop.querySelector('.dot')!.getBoundingClientRect();
      return [box.left - from.left + box.width / 2, box.top - from.top + box.height / 2];
    });
    const wide = innerWidth >= 900;
    let d = `M${dots[0].join(' ')}`;
    for (let i = 1; i < dots.length; i++) {
      const [a, b] = dots[i - 1];
      const [x, y] = dots[i];
      const middle = (b + y) / 2;
      if (!wide) d += `C${a} ${middle} ${x} ${middle} ${x} ${y}`;
      else if (Math.abs(y - b) < 9) d += `Q${(a + x) / 2} ${b - 34} ${x} ${y}`;
      else d += `C${a + 90} ${b + 60} ${x + 90} ${y - 60} ${x} ${y}`;
    }
    edge.setAttribute('d', d);
    line.setAttribute('d', d);
    length = line.getTotalLength();
    line.style.strokeDasharray = String(length);

    const points = Array.from({ length: STEPS + 1 }, (_, k) => line.getPointAtLength((k / STEPS) * length));
    marks = dots.map(([x, y]) => {
      const far = points.map((point) => Math.hypot(point.x - x, point.y - y));
      return far.indexOf(Math.min(...far)) / STEPS;
    });
    move(way.getBoundingClientRect());
  };

  const size = new ResizeObserver(lay);
  size.observe(way);
  const unfollow = follow(way, move);
  return () => {
    size.disconnect();
    unfollow();
  };
}
