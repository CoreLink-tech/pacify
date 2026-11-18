"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq, and } from "drizzle-orm";
import { db } from "@/lib/db";
import { users, departments, academicLevels } from "@/database/schema";
import { getCurrentUser } from "@/lib/auth/get-current-user";
import { onboardingSchema } from "@/schemas/onboarding";

export type OnboardingState = {
  error?: string;
  success?: boolean;
};

export async function completeOnboarding(
  _prev: OnboardingState,
  formData: FormData
): Promise<OnboardingState> {
  const user = await getCurrentUser();
  if (!user) {
    return { error: "You must be signed in to complete onboarding." };
  }

  if (user.onboardingCompleted) {
    redirect("/dashboard");
  }

  const raw = {
    facultyId: formData.get("facultyId") as string,
    departmentId: formData.get("departmentId") as string,
    levelId: formData.get("levelId") as string,
  };

  const parsed = onboardingSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.errors[0]?.message ?? "Invalid input" };
  }

  const { facultyId, departmentId, levelId } = parsed.data;

  // Validate department belongs to the selected faculty
  const department = await db.query.departments.findFirst({
    where: and(
      eq(departments.id, departmentId),
      eq(departments.facultyId, facultyId),
      eq(departments.isActive, true)
    ),
  });

  if (!department) {
    return { error: "Selected department does not belong to the chosen faculty." };
  }

  // Validate level exists and is active
  const level = await db.query.academicLevels.findFirst({
    where: and(eq(academicLevels.id, levelId), eq(academicLevels.isActive, true)),
  });

  if (!level) {
    return { error: "Selected level is not available." };
  }

  // Only allow 100-level for initial launch
  if (level.code !== "100") {
    return { error: "Only 100 Level is supported in the current launch." };
  }

  await db
    .update(users)
    .set({
      facultyId,
      departmentId,
      levelId,
      onboardingCompleted: true,
      updatedAt: new Date(),
    })
    .where(eq(users.id, user.id));

  revalidatePath("/dashboard");
  revalidatePath("/onboarding");
  redirect("/dashboard");
}
