"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/get-current-user";
import { createCourse } from "@/services/courses";

const schema = z.object({
  code: z.string().min(2).max(30),
  title: z.string().min(2).max(200),
  description: z.string().max(1000).optional().nullable(),
  creditUnits: z.coerce.number().int().min(0).max(12).optional().nullable(),
  facultyId: z.string().optional().nullable(),
  departmentId: z.string().optional().nullable(),
  levelId: z.string().optional().nullable(),
});

export type CourseActionState = { error?: string; success?: boolean };

export async function createCourseAction(
  _prev: CourseActionState,
  formData: FormData
): Promise<CourseActionState> {
  await requireAdmin();

  const parsed = schema.safeParse({
    code: formData.get("code"),
    title: formData.get("title"),
    description: formData.get("description") || null,
    creditUnits: formData.get("creditUnits") || null,
    facultyId: formData.get("facultyId") || null,
    departmentId: formData.get("departmentId") || null,
    levelId: formData.get("levelId") || null,
  });

  if (!parsed.success) {
    return { error: parsed.error.errors[0]?.message ?? "Invalid input" };
  }

  try {
    await createCourse(parsed.data);
    revalidatePath("/admin/courses");
    revalidatePath("/admin");
    return { success: true };
  } catch (err: unknown) {
    const message =
      err instanceof Error && err.message.includes("UNIQUE")
        ? "A course with this code already exists."
        : "Failed to create course.";
    return { error: message };
  }
}
