/**
 * Shared rate limiter for sensitive actions (redeem, code generation, practice).
 * Primary store is a Turso `rate_limits` table so all Vercel instances share state.
 * On any DB failure, falls back to an in-memory Map so students are never blocked
 * by a limiter outage (also covers the table not having been pushed yet).
 */

import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { rateLimits } from "@/database/schema";

type Entry = { count: number; resetAt: number };

const memoryStore = new Map<string, Entry>();

function memoryRateLimit(params: {
  key: string;
  limit: number;
  windowMs: number;
}): { ok: boolean; remaining: number } {
  const now = Date.now();
  const entry = memoryStore.get(params.key);

  if (!entry || entry.resetAt < now) {
    memoryStore.set(params.key, { count: 1, resetAt: now + params.windowMs });
    return { ok: true, remaining: params.limit - 1 };
  }

  if (entry.count >= params.limit) {
    return { ok: false, remaining: 0 };
  }

  entry.count += 1;
  return { ok: true, remaining: params.limit - entry.count };
}

/**
 * Atomic upsert against Turso. Returns null on any failure so the caller can
 * fall back to the in-memory limiter.
 */
async function dbRateLimit(params: {
  key: string;
  limit: number;
  windowMs: number;
}): Promise<{ ok: boolean; remaining: number } | null> {
  const now = Date.now();
  const resetAt = now + params.windowMs;

  try {
    const rows = await db
      .insert(rateLimits)
      .values({
        key: params.key,
        count: 1,
        resetAt,
      })
      .onConflictDoUpdate({
        target: rateLimits.key,
        set: {
          count: sql`CASE
            WHEN ${rateLimits.resetAt} < ${now} THEN 1
            ELSE ${rateLimits.count} + 1
          END`,
          resetAt: sql`CASE
            WHEN ${rateLimits.resetAt} < ${now} THEN ${resetAt}
            ELSE ${rateLimits.resetAt}
          END`,
        },
      })
      .returning({
        count: rateLimits.count,
        resetAt: rateLimits.resetAt,
      });

    const row = rows[0];
    if (!row) return null;

    const count = Number(row.count);
    if (count > params.limit) {
      // Cap stored count so repeated over-limit hits do not inflate forever.
      await db
        .update(rateLimits)
        .set({ count: params.limit })
        .where(sql`${rateLimits.key} = ${params.key} AND ${rateLimits.count} > ${params.limit}`);
      return { ok: false, remaining: 0 };
    }

    // Opportunistic cleanup of expired rows (best-effort).
    if (Math.random() < 0.02) {
      void db
        .delete(rateLimits)
        .where(sql`${rateLimits.resetAt} < ${now}`)
        .catch(() => {});
    }

    return { ok: true, remaining: params.limit - count };
  } catch (err) {
    console.error("[PACIFY] rate_limits DB error, falling back to memory:", err);
    return null;
  }
}

/**
 * Rate-limit a key. Shared across serverless instances when Turso is available.
 * Returns the same shape as before; now async — callers must await.
 */
export async function rateLimit(params: {
  key: string;
  limit: number;
  windowMs: number;
}): Promise<{ ok: boolean; remaining: number }> {
  const fromDb = await dbRateLimit(params);
  if (fromDb) return fromDb;
  return memoryRateLimit(params);
}
