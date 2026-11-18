import { auth, currentUser } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { users, type UserRole } from "@/database/schema";
import { isAdminRole } from "./roles";

export type PacifyUser = typeof users.$inferSelect;

/**
 * Returns the authenticated PACIFY user record.
 * Creates a minimal record on first login if one does not exist.
 * Never trusts client-supplied IDs — identity always comes from Clerk session.
 */
export async function getCurrentUser(): Promise<PacifyUser | null> {
  const { userId } = await auth();
  if (!userId) return null;

  let existing = await db.query.users.findFirst({
    where: eq(users.id, userId),
  });

  if (existing) {
    // Optionally promote to SUPER_ADMIN if configured
    const superAdminId = process.env.SUPER_ADMIN_CLERK_ID;
    if (
      superAdminId &&
      superAdminId === userId &&
      existing.role !== "SUPER_ADMIN"
    ) {
      const [updated] = await db
        .update(users)
        .set({ role: "SUPER_ADMIN", updatedAt: new Date() })
        .where(eq(users.id, userId))
        .returning();
      return updated ?? existing;
    }
    return existing;
  }

  // First-time user: create from Clerk profile
  const clerkUser = await currentUser();
  if (!clerkUser) return null;

  const email =
    clerkUser.emailAddresses.find(
      (e) => e.id === clerkUser.primaryEmailAddressId
    )?.emailAddress ??
    clerkUser.emailAddresses[0]?.emailAddress ??
    "";

  // Determine initial role
  let role: UserRole = "STUDENT";
  if (process.env.SUPER_ADMIN_CLERK_ID === userId) {
    role = "SUPER_ADMIN";
  }

  try {
    const [created] = await db
      .insert(users)
      .values({
        id: userId,
        email,
        firstName: clerkUser.firstName,
        lastName: clerkUser.lastName,
        imageUrl: clerkUser.imageUrl,
        role,
        onboardingCompleted: false,
        isActive: true,
      })
      .returning();

    return created ?? null;
  } catch (err) {
    // Race condition: another request may have created the user
    existing = await db.query.users.findFirst({
      where: eq(users.id, userId),
    });
    return existing ?? null;
  }
}

/**
 * Require an authenticated user. Throws if missing.
 */
export async function requireUser(): Promise<PacifyUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("UNAUTHORIZED");
  }
  if (!user.isActive) {
    throw new Error("ACCOUNT_DISABLED");
  }
  return user;
}

/**
 * Require an admin-level role.
 */
export async function requireAdmin(): Promise<PacifyUser> {
  const user = await requireUser();
  if (!isAdminRole(user.role as UserRole)) {
    throw new Error("FORBIDDEN");
  }
  return user;
}

/**
 * Check whether the current user has completed academic onboarding.
 */
export async function requiresOnboarding(): Promise<boolean> {
  const user = await getCurrentUser();
  return !!user && !user.onboardingCompleted;
}
