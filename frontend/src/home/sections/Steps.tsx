import { type CSSProperties, useEffect, useRef } from 'react';
import { tilt } from '../motion';
import { HEIGHT, paintScreen, type ScreenKind, screenFontsReady, WIDTH } from '../screens';
import { useTexts } from '../useTexts';

const SCREENS: ScreenKind[] = ['chat', 'join', 'scan'];

/** What an owner does to start: cards that pile up on a phone and stand side by side on a computer. */
export function Steps() {
  const { t } = useTexts();
  return (
    <>
      <h2>{t.steps.title}</h2>
      <ol>
        {t.steps.list.map((step, i) => (
          <li key={i} style={{ '--i': i } as CSSProperties}>
            <h3>
              <span>{i + 1}</span>
              {step.title}
            </h3>
            <p>{step.text}</p>
            <Phone kind={SCREENS[i]} />
          </li>
        ))}
      </ol>
    </>
  );
}

function Phone({ kind }: { kind: ScreenKind }) {
  const { t } = useTexts();
  const phone = useRef<HTMLDivElement>(null);
  const screen = useRef<HTMLCanvasElement>(null);

  useEffect(() => tilt(phone.current!, { max: 12 }), []);
  useEffect(() => {
    const pen = screen.current!.getContext('2d')!;
    let gone = false;
    void screenFontsReady().then(() => {
      if (!gone) paintScreen(pen, kind, t.screen);
    });
    return () => {
      gone = true;
    };
  }, [kind, t]);

  return (
    <div className="phone" ref={phone} aria-hidden="true">
      <canvas ref={screen} width={WIDTH} height={HEIGHT} />
    </div>
  );
}
