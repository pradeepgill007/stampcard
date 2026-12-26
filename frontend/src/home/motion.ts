// Movement that the sections share. Every function returns how to stop it, so it fits into an effect.

let lessMotion: MediaQueryList | undefined;
/** Whether the visitor asked their device for less motion. */
export const calm = () => (lessMotion ??= matchMedia('(prefers-reduced-motion: reduce)')).matches;

/** A short buzz on phones that can do it. Browsers allow it only after the first touch. */
export function buzz(ms = 12) {
  if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(ms);
}

const clamp = (value: number) => Math.min(1, Math.max(-1, value));

interface Follower {
  element: Element;
  near: boolean;
  move: (box: DOMRect) => void;
}
const followers = new Set<Follower>();
let frame = 0;

/** Reads every place first and writes afterwards, so that the page is laid out once per frame. */
function moveAll() {
  frame = 0;
  const due = [...followers]
    .filter((f) => f.near)
    .map((f) => ({ move: f.move, box: f.element.getBoundingClientRect() }));
  for (const { move, box } of due) move(box);
}
const soonMoveAll = () => {
  frame ||= requestAnimationFrame(moveAll);
};

/** Calls `move` with the place of `element` now, and again while the page scrolls and it is on or near the screen. */
export function follow(element: Element, move: (box: DOMRect) => void) {
  const follower: Follower = { element, near: false, move };
  if (!followers.size) {
    addEventListener('scroll', soonMoveAll, { passive: true });
    addEventListener('resize', soonMoveAll);
  }
  followers.add(follower);
  const eye = new IntersectionObserver(
    (entries) => {
      follower.near = entries[entries.length - 1].isIntersecting;
      soonMoveAll();
    },
    { rootMargin: '30% 0px' },
  );
  eye.observe(element);
  move(element.getBoundingClientRect());

  return () => {
    eye.disconnect();
    followers.delete(follower);
    if (followers.size) return;
    removeEventListener('scroll', soonMoveAll);
    removeEventListener('resize', soonMoveAll);
  };
}

/** Leans an element towards the finger or mouse, up to `max` degrees, and lets it spring back. With `lean`, scrolling
 *  tips it a little too. Sets --rx and --ry (the angles) and --gx (0 to 1, for a shine that wanders along). */
export function tilt(element: HTMLElement, { max = 14, lean = 0 } = {}) {
  const events = new AbortController();
  const { signal } = events;
  let x = 0;
  let y = 0;
  let toX = 0;
  let toY = 0;
  let fromScroll = 0;
  let held = false;
  let next = 0;

  const turn = () => {
    next = 0;
    x += (toX - x) * 0.16;
    y += (toY + fromScroll - y) * 0.16;
    element.style.setProperty('--ry', `${x.toFixed(2)}deg`);
    element.style.setProperty('--rx', `${y.toFixed(2)}deg`);
    element.style.setProperty('--gx', (0.5 + x / max / 2).toFixed(3));
    if (Math.abs(toX - x) + Math.abs(toY + fromScroll - y) > 0.03) go();
  };
  const go = () => {
    next ||= requestAnimationFrame(turn);
  };
  const towards = (e: PointerEvent) => {
    const box = element.getBoundingClientRect();
    toX = clamp(((e.clientX - box.left) / box.width - 0.5) * 2) * max;
    toY = -clamp(((e.clientY - box.top) / box.height - 0.5) * 2) * max;
    go();
  };
  const back = () => {
    held = false;
    toX = toY = 0;
    go();
  };

  element.addEventListener(
    'pointerdown',
    (e) => {
      held = true;
      towards(e);
    },
    { signal },
  );
  element.addEventListener(
    'pointermove',
    (e) => {
      if (held || e.pointerType === 'mouse') towards(e);
    },
    { signal },
  );
  for (const type of ['pointerleave', 'pointerup', 'pointercancel']) {
    element.addEventListener(type, back, { signal });
  }
  const unfollow =
    lean && !calm()
      ? follow(element, (box) => {
          fromScroll = clamp((box.top + box.height / 2 - innerHeight / 2) / innerHeight) * lean;
          go();
        })
      : undefined;
  go();

  return () => {
    events.abort();
    unfollow?.();
    cancelAnimationFrame(next);
  };
}

/** Calls `run` once, when the element has filled the middle of the screen for `ms`. */
export function once(element: Element, ms: number, run: () => void) {
  let wait = 0;
  const eye = new IntersectionObserver(
    (entries) => {
      clearTimeout(wait);
      if (!entries[entries.length - 1].isIntersecting) return;
      wait = window.setTimeout(() => {
        eye.disconnect();
        run();
      }, ms);
    },
    { rootMargin: '-35% 0px' },
  );
  eye.observe(element);
  return () => {
    clearTimeout(wait);
    eye.disconnect();
  };
}
