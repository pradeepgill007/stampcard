import { type RefObject, useEffect, useEffectEvent, useRef, useState } from 'react';
import type { Lang } from '@/lib/i18n';
import { Picture } from './Picture';
import { soon } from './soon';
import { useTexts } from './useTexts';

/** What a 3D scene can do from outside. */
export interface SceneHandle {
  /** Writes the words on the things in the scene. */
  speak?: (lang: Lang) => void;
  /** Stops the scene and gives its graphics memory back. */
  dispose: () => void;
}

/** A 3D scene. Its code is loaded, and the scene built, shortly before it comes into view. */
export function Scene<Handle extends SceneHandle>({
  build,
  picture,
  ref,
}: {
  /** Runs only once, so the values around it stay as they were then. */
  build: (host: HTMLElement) => Promise<Handle>;
  /** Shown instead where the browser can't draw 3D. */
  picture: string;
  ref?: RefObject<Handle | null>;
}) {
  const { lang } = useTexts();
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<Handle>(null);
  const [failed, setFailed] = useState(false);

  const keep = useEffectEvent((made: Handle | null) => {
    scene.current = made;
    if (ref) ref.current = made;
    made?.speak?.(lang);
  });
  const load = useEffectEvent((element: HTMLElement) => build(element));

  useEffect(() => {
    const element = host.current!;
    let gone = false;
    const callOff = soon(element, async () => {
      const made = await load(element).catch(() => null);
      if (gone) {
        made?.dispose();
        return;
      }
      keep(made);
      setFailed(!made);
    });
    return () => {
      gone = true;
      callOff();
      scene.current?.dispose();
      keep(null);
    };
  }, []);

  useEffect(() => scene.current?.speak?.(lang), [lang]);

  return (
    <div className="scene" ref={host} aria-hidden="true">
      {failed && <Picture src={picture} className="instead" />}
    </div>
  );
}
