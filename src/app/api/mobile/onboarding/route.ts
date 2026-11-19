import { NextResponse } from "next/server";
import { mobileAuth, serializeUser } from "@/lib/mobile/auth";
import { eq, and } from "drizzle-orm";
import { db } from "@/lib/db";
import { users, departments, academicLevels } from "@/database/schema";
import { onboardingSchema } from "@/schemas/onboarding";

export async function POST(request: Request) {
  const a = await mobileAuth();
  if (!a.ok) return a.response;
  const user = a.user;
  if (user.onboardingCompleted)
    return NextResponse.json({ user: serializeUser(user), alreadyCompleted: true });
  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "INVALID_JSON", message: "Invalid request body." }, { status: 400 });
  }
  const parsed = onboardingSchema.safeParse(body);
  if (!parsed.success)
    return NextResponse.json({ error: "INVALID_INPUT", message: parsed.error.errors[0]?.message ?? "Invalid input" }, { status: 422 });
  const { facultyId, departmentId, levelId } = parsed.data;
  const dept = await db.query.departments.findFirst({ where: and(eq(departments.id, departmentId), eq(departments.facultyId, facultyId), eq(departments.isActive, true)) });
  if (!dept) return NextResponse.json({ error: "INVALID_DEPARTMENT", message: "Selected department does not belong to the chosen faculty." }, { status: 422 });
  const lvl = await db.query.academicLevels.findFirst({ where: and(eq(academicLevels.id, levelId), eq(academicLevels.isActive, true)) });
  if (!lvl) return NextResponse.json({ error: "INVALID_LEVEL", message: "Selected level is not available." }, { status: 422 });
  if (lvl.code !== "100") return NextResponse.json({ error: "LEVEL_NOT_SUPPORTED", message: "Only 100 Level is supported in the current launch." }, { status: 422 });
  const [updated] = await db.update(users).set({ facultyId, departmentId, levelId, onboardingCompleted: true, updatedAt: new Date() }).where(eq(users.id, user.id)).returning();
  return NextResponse.json({ user: serializeUser(updated ?? user) });
}
