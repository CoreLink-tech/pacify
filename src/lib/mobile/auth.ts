import { NextResponse } from "next/server";
import { requireUser, type PacifyUser } from "@/lib/auth/get-current-user";

export type MobileAuthResult =
  | { ok: true; user: PacifyUser }
  | { ok: false; response: NextResponse };

function errorBody(status: number, error: string, message: string) {
  return NextResponse.json({ error, message }, { status });
}

/** Resolve the Clerk session (Authorization: Bearer <Clerk JWT> from the
 *  Clerk Android SDK) to a PACIFY user. Never trusts a client userId. */
export async function mobileAuth(): Promise<MobileAuthResult> {
  let user: PacifyUser;
  try {
    user = await requireUser();
  } catch (e) {
    const msg = e instanceof Error ? e.message : "UNAUTHORIZED";
    if (msg === "ACCOUNT_DISABLED")
      return { ok: false, response: errorBody(403, msg, "Your account is disabled. Contact support.") };
    return { ok: false, response: errorBody(401, "UNAUTHORIZED", "Sign in to continue.") };
  }
  return { ok: true, user };
}

export async function requireEntitled(user: PacifyUser) {
  const { hasActiveSubscription } = await import("@/lib/auth/subscription");
  const entitled = await hasActiveSubscription(user.id);
  if (!entitled)
    return { ok: false as const, response: errorBody(403, "SUBSCRIPTION_REQUIRED", "Activate semester access to open this content.") };
  return { ok: true as const, entitled };
}

export function serializeUser(u: PacifyUser) {
  return {
    id: u.id,
    email: u.email,
    firstName: u.firstName,
    lastName: u.lastName,
    imageUrl: u.imageUrl,
    role: u.role,
    facultyId: u.facultyId,
    departmentId: u.departmentId,
    levelId: u.levelId,
    onboardingCompleted: u.onboardingCompleted,
    isActive: u.isActive,
    createdAt: u.createdAt?.toISOString?.() ?? null,
    updatedAt: u.updatedAt?.toISOString?.() ?? null,
  };
}
