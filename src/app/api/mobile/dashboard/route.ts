import { NextResponse } from "next/server";
import { mobileAuth } from "@/lib/mobile/auth";
import { hasActiveSubscription } from "@/lib/auth/subscription";
import { getStudentCourses, getRecentProgress } from "@/services/learning";
import { db } from "@/lib/db";
import { faculties, departments, academicLevels } from "@/database/schema";
import { eq } from "drizzle-orm";

export async function GET() {
  const a = await mobileAuth();
  if (!a.ok) return a.response;
  const user = a.user;
  if (!user.onboardingCompleted)
    return NextResponse.json({ error: "ONBOARDING_REQUIRED", message: "Complete your academic profile first." }, { status: 409 });
  const lookups = async (id: string | null, table: any) => id ? (await db.select().from(table).where(eq(table.id, id)).limit(1))[0] ?? null : null;
  const [faculty, department, level, entitled] = await Promise.all([
    lookups(user.facultyId, faculties), lookups(user.departmentId, departments), lookups(user.levelId, academicLevels), hasActiveSubscription(user.id),
  ]);
  const courses = entitled ? await getStudentCourses({ facultyId: user.facultyId, departmentId: user.departmentId, levelId: user.levelId }) : [];
  const recent = await getRecentProgress(user.id, 5);
  return NextResponse.json({
    profile: { faculty: faculty?.name ?? null, department: department?.name ?? null, level: level?.name ?? null },
    entitled,
    courses: courses.map((c) => ({ id: c.id, code: c.code, title: c.title, creditUnits: c.creditUnits })),
    recentProgress: recent.map((r: any) => ({ topicId: r.topicId, topicTitle: r.topicTitle, courseId: r.courseId, courseCode: r.courseCode, isCompleted: r.isCompleted, lastAccessedAt: r.lastAccessedAt?.toISOString?.() ?? null })),
  });
}
