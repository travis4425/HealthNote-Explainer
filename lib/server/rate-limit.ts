export type RateLimitRoute = "read" | "explain";

export type RateLimitResult =
  | { ok: true }
  | { ok: false; retryAfterSeconds: number };

const WINDOW_MS = 60 * 60 * 1000;
const MAX_KEYS = 10_000;

const ROUTE_LIMITS: Record<RateLimitRoute, number> = {
  read: 40,
  explain: 20,
};

interface WindowEntry {
  count: number;
  resetAt: number;
}

// shortcut: bộ nhớ từng instance, không chặn được nhiều IP, AD-10.
const store = new Map<string, WindowEntry>();

/** Check and consume one fixed-window rate-limit slot for `(route, ip)` at `now` ms. */
export function checkRateLimit(
  route: RateLimitRoute,
  ip: string,
  now: number = Date.now(),
): RateLimitResult {
  const key = `${route}:${ip}`;
  const limit = ROUTE_LIMITS[route];
  const existing = store.get(key);

  if (existing === undefined || now >= existing.resetAt) {
    if (existing !== undefined) {
      // Xoá rồi chèn lại để khoá vừa đặt lại không còn là "cũ nhất" khi bị loại.
      store.delete(key);
    } else if (store.size >= MAX_KEYS) {
      const oldestKey = store.keys().next().value;
      if (oldestKey !== undefined) {
        store.delete(oldestKey);
      }
    }
    store.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return { ok: true };
  }

  if (existing.count >= limit) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((existing.resetAt - now) / 1000),
    );
    return { ok: false, retryAfterSeconds };
  }

  existing.count += 1;
  return { ok: true };
}
