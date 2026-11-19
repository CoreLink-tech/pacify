import { NextResponse } from "next/server";
import { mobileAuth, requireEntitled } from "@/lib/mobile/auth";
import { getStudentCourses } from "@/services/learning";

export async function GET() {
  const a = await mobileAuth();
  if (!a.ok) return a.response;
  const e = await requireEntitled(a.user);
  if (!e.ok) return e.response;
  const courses = await getStudentCourses({ facultyId: a.user.facultyId, departmentId: a.user.departmentId, levelId: a.user.levelId });
  return NextResponse.json({ courses });
}
