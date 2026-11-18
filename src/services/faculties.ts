import { eq, asc, count } from "drizzle-orm";
import { db } from "@/lib/db";
import { faculties, departments } from "@/database/schema";
import { createId } from "@/lib/utils/id";

export async function listFaculties() {
  const rows = await db
    .select({
      id: faculties.id,
      name: faculties.name,
      code: faculties.code,
      description: faculties.description,
      isActive: faculties.isActive,
      createdAt: faculties.createdAt,
      departmentCount: count(departments.id),
    })
    .from(faculties)
    .leftJoin(departments, eq(departments.facultyId, faculties.id))
    .groupBy(faculties.id)
    .orderBy(asc(faculties.name));

  return rows;
}

export async function getFaculty(id: string) {
  return db.query.faculties.findFirst({
    where: eq(faculties.id, id),
  });
}

export async function createFaculty(data: {
  name: string;
  code: string;
  description?: string | null;
}) {
  const id = createId("fac");
  const [row] = await db
    .insert(faculties)
    .values({
      id,
      name: data.name.trim(),
      code: data.code.trim().toUpperCase(),
      description: data.description?.trim() || null,
      isActive: true,
    })
    .returning();
  return row;
}

export async function updateFaculty(
  id: string,
  data: {
    name?: string;
    code?: string;
    description?: string | null;
    isActive?: boolean;
  }
) {
  const [row] = await db
    .update(faculties)
    .set({
      ...(data.name !== undefined && { name: data.name.trim() }),
      ...(data.code !== undefined && { code: data.code.trim().toUpperCase() }),
      ...(data.description !== undefined && {
        description: data.description?.trim() || null,
      }),
      ...(data.isActive !== undefined && { isActive: data.isActive }),
      updatedAt: new Date(),
    })
    .where(eq(faculties.id, id))
    .returning();
  return row;
}
