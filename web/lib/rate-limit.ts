/** Sliding-window limit held in memory, which is enough for a single web server. */
export const LIMIT = 20;
export const WINDOW_MS = 10 * 60 * 1000;

const visits = new Map<string, number[]>();
let lastSweep = 0;

export function checkRateLimit(key: string, now = Date.now()) {
  if (now - lastSweep > WINDOW_MS) {
    for (const [k, times] of visits) {
      if (times[times.length - 1] <= now - WINDOW_MS) visits.delete(k);
    }
    lastSweep = now;
  }
  const recent = (visits.get(key) ?? []).filter((t) => t > now - WINDOW_MS);
  const allowed = recent.length < LIMIT;
  if (allowed) recent.push(now);
  visits.set(key, recent);
  return {
    allowed,
    retryAfterSeconds: allowed ? 0 : Math.ceil((recent[0] + WINDOW_MS - now) / 1000),
  };
}

/**
 * The address our own reverse proxy saw: the last entry it appended.
 * Earlier entries come from the visitor and can be faked.
 */
export function clientKey(headers: Headers) {
  return headers.get("x-forwarded-for")?.split(",").pop()?.trim() || "unknown";
}
