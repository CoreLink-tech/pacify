"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/get-current-user";
import { createFaculty, updateFaculty } from "@/services/faculties";

const facultySchema = z.object({
  name: z.string().min(2, "Name is required").max(120),
  code: z.string().min(2, "Code is required").max(20),
  description: z.string().max(500).optional().nullable(),
});

export type FacultyActionState = {
  error?: string;
  success?: boolean;
};

export async function createFacultyAction(
  _prev: FacultyActionState,
  formData: FormData
): Promise<FacultyActionState> {
  await requireAdmin();

  const parsed = facultySchema.safeParse({
    name: formData.get("name"),
    code: formData.get("code"),
    description: formData.get("description") || null,
  });

  if (!parsed.success) {
    return { error: parsed.error.errors[0]?.message ?? "Invalid input" };
  }

  try {
    await createFaculty(parsed.data);
    revalidatePath("/admin/faculties");
    revalidatePath("/admin");
    return { success: true };
  } catch (err: unknown) {
    const message =
      err instanceof Error && err.message.includes("UNIQUE")
        ? "A faculty with this code already exists."
        : "Failed to create faculty.";
    return { error: message };
  }
}

export async function toggleFacultyActiveAction(
  id: string,
  isActive: boolean
): Promise<FacultyActionState> {
  await requireAdmin();
  try {
    await updateFaculty(id, { isActive });
    revalidatePath("/admin/faculties");
    revalidatePath("/admin");
    return { success: true };
  } catch {
    return { error: "Failed to update faculty." };
  }
}
