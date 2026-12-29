/** Fixed-window counter held in memory. Used when no persistent store is configured. */
export function createLimiter(windowMs: number) {
  const hits = new Map<string, { count: number; reset: number }>();
  const hit = (key: string, limit: number, now = Date.now()) => {
    let entry = hits.get(key);
    if (!entry || entry.reset <= now) {
      if (hits.size > 10_000) hits.clear();
      entry = { count: 0, reset: now + windowMs };
      hits.set(key, entry);
    }
    if (entry.count >= limit) return { ok: false, remaining: 0 };
    entry.count += 1;
    return { ok: true, remaining: limit - entry.count };
  };
  /** Gives one unit back, for a request that failed through no fault of the caller. */
  hit.release = (key: string) => {
    const entry = hits.get(key);
    if (entry && entry.count > 0) entry.count -= 1;
  };
  return hit;
}
