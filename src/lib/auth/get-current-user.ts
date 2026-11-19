import { cache } from "react";
import { auth, currentUser } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { users, type UserRole } from "@/database/schema";
import { isAdminRole, isSuperAdminRole } from "./roles";

export type PacifyUser = typeof users.$inferSelect;

function superAdminEmails(): string[] {
  return (process.env.SUPER_ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * Promotes the user to SUPER_ADMIN when they match SUPER_ADMIN_CLERK_ID, or when
 * their Clerk-verified primary email is listed in SUPER_ADMIN_EMAILS.
 *
 * The email path only calls Clerk when the stored email already matches the
 * allow-list, so ordinary requests never pay for an extra network call.
 */
async function promoteIfConfigured(
  user: PacifyUser,
  userId: string
): Promise<PacifyUser> {
  if (user.role === "SUPER_ADMIN") return user;

  let allowed = !!process.env.SUPER_ADMIN_CLERK_ID &&
    process.env.SUPER_ADMIN_CLERK_ID === userId;

  if (!allowed && superAdminEmails().includes(user.email.toLowerCase())) {
    const clerkUser = await currentUser();
    const primary = clerkUser?.emailAddresses.find(
      (e) => e.id === clerkUser.primaryEmailAddressId
    );
    allowed =
      primary?.verification?.status === "verified" &&
      primary.emailAddress.toLowerCase() === user.email.toLowerCase();
  }

  if (!allowed) return user;

  const [updated] = await db
    .update(users)
    .set({ role: "SUPER_ADMIN", updatedAt: new Date() })
    .where(eq(users.id, userId))
    .returning();
  return updated ?? user;
}

/**
 * Returns the authenticated PACIFY user record.
 * Creates a minimal record on first login if one does not exist.
 * Never trusts client-supplied IDs — identity always comes from Clerk session.
 *
 * Wrapped in React cache(): layouts and pages in the same request share one
 * database lookup instead of each making their own.
 */
export const getCurrentUser = cache(async (): Promise<PacifyUser | null> => {
  const { userId } = await auth();
  if (!userId) return null;

  let existing = await db.query.users.findFirst({
    where: eq(users.id, userId),
  });

  if (existing) {
    return promoteIfConfigured(existing, userId);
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

  try {
    const [created] = await db
      .insert(users)
      .values({
        id: userId,
        email,
        firstName: clerkUser.firstName,
        lastName: clerkUser.lastName,
        imageUrl: clerkUser.imageUrl,
        role: "STUDENT",
        onboardingCompleted: false,
        isActive: true,
      })
      .returning();

    return created ? promoteIfConfigured(created, userId) : null;
  } catch {
    // Race condition: another request may have created the user
    existing = await db.query.users.findFirst({
      where: eq(users.id, userId),
    });
    return existing ? promoteIfConfigured(existing, userId) : null;
  }
});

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
 * Require the SUPER_ADMIN (CEO) role.
 */
export async function requireSuperAdmin(): Promise<PacifyUser> {
  const user = await requireUser();
  if (!isSuperAdminRole(user.role as UserRole)) {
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
