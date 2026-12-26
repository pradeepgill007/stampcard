interface Job {
  close: boolean;
  start: () => Promise<void>;
}
const waiting = new Set<Job>();
let lastScroll = 0;
let timer = 0;

/** Starts the next job in a quiet moment: nobody scrolls, and the browser has nothing else to do. */
function work() {
  timer = 0;
  const job = [...waiting].find((j) => j.close);
  if (!job) return;
  if (performance.now() - lastScroll < 260) {
    timer = window.setTimeout(work, 160);
    return;
  }
  const start = async () => {
    if (job.close && waiting.has(job)) await job.start();
    timer ||= window.setTimeout(work, 350);
  };
  // Safari has no requestIdleCallback.
  if ('requestIdleCallback' in window) requestIdleCallback(start, { timeout: 1200 });
  else setTimeout(start, 60);
}

/** Runs `run` once, before `host` shows: in a quiet moment from two and a half screens away, and at once when it is
 *  about to come on. While the page only rushes past, as after a tap on a link in the header, nothing is started.
 *  Returns how to call it off. */
export function soon(host: Element, run: () => Promise<void>) {
  const events = new AbortController();
  let near = false;
  let place = 0;
  let wait = 0;

  const callOff = () => {
    waiting.delete(job);
    events.abort();
    clearTimeout(wait);
    far.disconnect();
    nearby.disconnect();
  };
  const job: Job = {
    close: false,
    start: () => {
      callOff();
      return run();
    },
  };
  /** Starts as soon as the page has slowed down. */
  const whenSlow = () => {
    wait = 0;
    if (!near) return;
    if (Math.abs(scrollY - place) < innerHeight * 0.4) {
      void job.start();
      return;
    }
    place = scrollY;
    wait = window.setTimeout(whenSlow, 90);
  };

  const far = new IntersectionObserver(
    (entries) => {
      job.close = entries[entries.length - 1].isIntersecting;
      if (job.close) timer ||= window.setTimeout(work, 500);
    },
    { rootMargin: '250% 0px' },
  );
  const nearby = new IntersectionObserver(
    (entries) => {
      near = entries[entries.length - 1].isIntersecting;
      place = scrollY;
      if (near) wait ||= window.setTimeout(whenSlow, 90);
    },
    { rootMargin: '30% 0px' },
  );

  waiting.add(job);
  addEventListener('scroll', () => (lastScroll = performance.now()), {
    passive: true,
    signal: events.signal,
  });
  far.observe(host);
  nearby.observe(host);
  return callOff;
}
