import { eq, asc, and } from "drizzle-orm";
import { db } from "@/lib/db";
import { departments, faculties } from "@/database/schema";
import { createId } from "@/lib/utils/id";

export async function listDepartments() {
  return db
    .select({
      id: departments.id,
      name: departments.name,
      code: departments.code,
      description: departments.description,
      isActive: departments.isActive,
      facultyId: departments.facultyId,
      facultyName: faculties.name,
      createdAt: departments.createdAt,
    })
    .from(departments)
    .leftJoin(faculties, eq(departments.facultyId, faculties.id))
    .orderBy(asc(faculties.name), asc(departments.name));
}

export async function createDepartment(data: {
  facultyId: string;
  name: string;
  code: string;
  description?: string | null;
}) {
  const id = createId("dept");
  const [row] = await db
    .insert(departments)
    .values({
      id,
      facultyId: data.facultyId,
      name: data.name.trim(),
      code: data.code.trim().toUpperCase(),
      description: data.description?.trim() || null,
      isActive: true,
    })
    .returning();
  return row;
}

export async function updateDepartment(
  id: string,
  data: {
    name?: string;
    code?: string;
    description?: string | null;
    isActive?: boolean;
    facultyId?: string;
  }
) {
  const [row] = await db
    .update(departments)
    .set({
      ...(data.name !== undefined && { name: data.name.trim() }),
      ...(data.code !== undefined && { code: data.code.trim().toUpperCase() }),
      ...(data.description !== undefined && {
        description: data.description?.trim() || null,
      }),
      ...(data.isActive !== undefined && { isActive: data.isActive }),
      ...(data.facultyId !== undefined && { facultyId: data.facultyId }),
      updatedAt: new Date(),
    })
    .where(eq(departments.id, id))
    .returning();
  return row;
}
