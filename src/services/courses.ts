import { eq, asc } from "drizzle-orm";
import { db } from "@/lib/db";
import { courses, faculties, departments, academicLevels } from "@/database/schema";
import { createId } from "@/lib/utils/id";

export async function listCourses() {
  return db
    .select({
      id: courses.id,
      code: courses.code,
      title: courses.title,
      description: courses.description,
      creditUnits: courses.creditUnits,
      isActive: courses.isActive,
      facultyId: courses.facultyId,
      departmentId: courses.departmentId,
      levelId: courses.levelId,
      facultyName: faculties.name,
      departmentName: departments.name,
      levelName: academicLevels.name,
    })
    .from(courses)
    .leftJoin(faculties, eq(courses.facultyId, faculties.id))
    .leftJoin(departments, eq(courses.departmentId, departments.id))
    .leftJoin(academicLevels, eq(courses.levelId, academicLevels.id))
    .orderBy(asc(courses.code));
}

export async function createCourse(data: {
  code: string;
  title: string;
  description?: string | null;
  creditUnits?: number | null;
  facultyId?: string | null;
  departmentId?: string | null;
  levelId?: string | null;
}) {
  const id = createId("crs");
  const [row] = await db
    .insert(courses)
    .values({
      id,
      code: data.code.trim().toUpperCase(),
      title: data.title.trim(),
      description: data.description?.trim() || null,
      creditUnits: data.creditUnits ?? null,
      facultyId: data.facultyId || null,
      departmentId: data.departmentId || null,
      levelId: data.levelId || null,
      isActive: true,
    })
    .returning();
  return row;
}
