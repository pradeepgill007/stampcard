import { useState } from 'react';
import { Scene } from '../Scene';
import { useTexts } from '../useTexts';

/** A paper card gets crumpled and thrown away, and the phone takes over, again and again. */
export function Hero() {
  const { t } = useTexts();
  const [star, setStar] = useState<'waiting' | 'on' | 'off'>('waiting');
  return (
    <>
      <Scene
        picture="/home/phone.webp"
        build={async (host) => (await import('../scenes/paper')).paper(host, setStar)}
      />
      <h1>
        <span>{t.hero.first}</span> <span>{t.hero.second}</span>
      </h1>
      <div className={`star ${star}`} aria-hidden="true">
        <span>{t.hero.bang}</span>
      </div>
    </>
  );
}
