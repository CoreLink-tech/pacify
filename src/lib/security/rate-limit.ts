/**
 * Simple in-memory rate limiter for sensitive actions (redeem, code generation).
 * For multi-instance production, replace with Redis or Upstash.
 */

type Entry = { count: number; resetAt: number };

const store = new Map<string, Entry>();

export function rateLimit(params: {
  key: string;
  limit: number;
  windowMs: number;
}): { ok: boolean; remaining: number } {
  const now = Date.now();
  const entry = store.get(params.key);

  if (!entry || entry.resetAt < now) {
    store.set(params.key, { count: 1, resetAt: now + params.windowMs });
    return { ok: true, remaining: params.limit - 1 };
  }

  if (entry.count >= params.limit) {
    return { ok: false, remaining: 0 };
  }

  entry.count += 1;
  return { ok: true, remaining: params.limit - entry.count };
}
