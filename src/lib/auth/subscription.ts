import { eq, and } from "drizzle-orm";
import { db } from "@/lib/db";
import { subscriptions, semesters } from "@/database/schema";
import type { PacifyUser } from "./get-current-user";

/**
 * Returns the user's active subscription for the current active semester, if any.
 * Access control must always be enforced on the server.
 */
export async function getActiveSubscription(userId: string) {
  const [activeSemester] = await db
    .select()
    .from(semesters)
    .where(eq(semesters.isActive, true))
    .limit(1);

  if (!activeSemester) return null;

  const [sub] = await db
    .select()
    .from(subscriptions)
    .where(
      and(
        eq(subscriptions.userId, userId),
        eq(subscriptions.semesterId, activeSemester.id),
        eq(subscriptions.status, "ACTIVE")
      )
    )
    .limit(1);

  return sub ?? null;
}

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
