export const BURST_STAMPS = 4;
export const BURST_MS = 10 * 60_000;

/**
 * Unusual activity on one card: the most stamps within any 10 minutes, if that's
 * at least 4 (a family order of two or three coffees is normal). `times` oldest first.
 */
export function findBurst(times: Date[]): { count: number; at: Date } | null {
  let best: { count: number; at: Date } | null = null;
  let from = 0;
  times.forEach((at, to) => {
    while (at.getTime() - times[from].getTime() > BURST_MS) from++;
    const count = to - from + 1;
    if (count >= BURST_STAMPS && count >= (best?.count ?? 0)) best = { count, at };
  });
  return best;
}
