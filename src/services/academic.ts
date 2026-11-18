import { eq, and, asc } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  faculties,
  departments,
  academicLevels,
  courses,
  topics,
} from "@/database/schema";

export async function getActiveFaculties() {
  return db
    .select({
      id: faculties.id,
      name: faculties.name,
      code: faculties.code,
    })
    .from(faculties)
    .where(eq(faculties.isActive, true))
    .orderBy(asc(faculties.name));
}

export async function getDepartmentsByFaculty(facultyId: string) {
  return db
    .select({
      id: departments.id,
      name: departments.name,
      code: departments.code,
      facultyId: departments.facultyId,
    })
    .from(departments)
    .where(
      and(eq(departments.facultyId, facultyId), eq(departments.isActive, true))
    )
    .orderBy(asc(departments.name));
}

export async function getActiveLevels() {
  return db
    .select({
      id: academicLevels.id,
      name: academicLevels.name,
      code: academicLevels.code,
      order: academicLevels.order,
    })
    .from(academicLevels)
    .where(eq(academicLevels.isActive, true))
    .orderBy(asc(academicLevels.order));
}

export async function getFacultyById(id: string) {
  return db.query.faculties.findFirst({
    where: eq(faculties.id, id),
  });
}

export async function getDepartmentById(id: string) {
  return db.query.departments.findFirst({
    where: eq(departments.id, id),
  });
}
