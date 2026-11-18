"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/get-current-user";
import { createDepartment } from "@/services/departments";

const schema = z.object({
  facultyId: z.string().min(1, "Faculty is required"),
  name: z.string().min(2, "Name is required").max(120),
  code: z.string().min(2, "Code is required").max(20),
  description: z.string().max(500).optional().nullable(),
});

export type DeptActionState = { error?: string; success?: boolean };

export async function createDepartmentAction(
  _prev: DeptActionState,
  formData: FormData
): Promise<DeptActionState> {
  await requireAdmin();

  const parsed = schema.safeParse({
    facultyId: formData.get("facultyId"),
    name: formData.get("name"),
    code: formData.get("code"),
    description: formData.get("description") || null,
  });

  if (!parsed.success) {
    return { error: parsed.error.errors[0]?.message ?? "Invalid input" };
  }

  try {
    await createDepartment(parsed.data);
    revalidatePath("/admin/departments");
    revalidatePath("/admin");
    return { success: true };
  } catch (err: unknown) {
    const message =
      err instanceof Error && err.message.includes("UNIQUE")
        ? "A department with this code already exists."
        : "Failed to create department.";
    return { error: message };
  }
}
