import { NextResponse } from "next/server";
import { mobileAuth } from "@/lib/mobile/auth";
import { db } from "@/lib/db";
import { faculties, departments, academicLevels } from "@/database/schema";
import { eq } from "drizzle-orm";

export async function GET(request: Request) {
  const a = await mobileAuth();
  if (!a.ok) return a.response;
  const { searchParams } = new URL(request.url);
  const facultyId = searchParams.get("facultyId");
  const facs = await db.select().from(faculties).where(eq(faculties.isActive, true));
  const deps = facultyId
    ? await db.select().from(departments).where(eq(departments.facultyId, facultyId))
    : [];
  const levels = await db.select().from(academicLevels).where(eq(academicLevels.isActive, true));
  const map = (rows: any[]) => rows.map((r) => ({ id: r.id, name: r.name, code: r.code, facultyId: r.facultyId ?? null }));
  return NextResponse.json({ faculties: map(facs), departments: map(deps), levels: map(levels) });
}
