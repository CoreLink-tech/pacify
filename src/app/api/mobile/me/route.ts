import { NextResponse } from "next/server";
import { mobileAuth, serializeUser } from "@/lib/mobile/auth";
import { getActiveSemester, getUserSubscriptionForSemester } from "@/services/subscriptions";
import { hasActiveSubscription } from "@/lib/auth/subscription";

export async function GET() {
  const a = await mobileAuth();
  if (!a.ok) return a.response;
  const semester = await getActiveSemester();
  const sub = semester ? await getUserSubscriptionForSemester(a.user.id, semester.id) : null;
  return NextResponse.json({
    user: serializeUser(a.user),
    entitled: await hasActiveSubscription(a.user.id),
    semester: semester ? { id: semester.id, name: semester.name, code: semester.code, priceNaira: semester.priceNaira } : null,
    subscription: sub ? { id: sub.id, status: sub.status, activatedAt: sub.activatedAt?.toISOString?.() ?? null } : null,
  });
}
