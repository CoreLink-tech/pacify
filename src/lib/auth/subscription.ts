import { cache } from "react";
import { eq, and } from "drizzle-orm";
import { db } from "@/lib/db";
import { subscriptions, semesters } from "@/database/schema";
import type { PacifyUser } from "./get-current-user";

/**
 * Returns the user's active subscription for the current active semester, if any.
 * Access control must always be enforced on the server.
 *
 * One joined query (was two sequential round trips) and cached per request,
 * so calling it from several places on one page costs a single database hit.
 */
export const getActiveSubscription = cache(async (userId: string) => {
  const [row] = await db
    .select({ subscription: subscriptions })
    .from(subscriptions)
    .innerJoin(semesters, eq(subscriptions.semesterId, semesters.id))
    .where(
      and(
        eq(subscriptions.userId, userId),
        eq(subscriptions.status, "ACTIVE"),
        eq(semesters.isActive, true)
      )
    )
    .limit(1);

  return row?.subscription ?? null;
});

export async function requireActiveSubscription(user: PacifyUser) {
  const sub = await getActiveSubscription(user.id);
  if (!sub) {
    throw new Error("SUBSCRIPTION_REQUIRED");
  }
  return sub;
}

export async function hasActiveSubscription(userId: string): Promise<boolean> {
  const sub = await getActiveSubscription(userId);
  return !!sub;
}
