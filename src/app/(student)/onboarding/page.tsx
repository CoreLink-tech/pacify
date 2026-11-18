import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/get-current-user";
import {
  getActiveFaculties,
  getDepartmentsByFaculty,
  getActiveLevels,
} from "@/services/academic";
import { OnboardingForm } from "@/components/forms/onboarding-form";
import { db } from "@/lib/db";
import { departments } from "@/database/schema";
import { eq } from "drizzle-orm";

export default async function OnboardingPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/sign-in");
  }

  if (user.onboardingCompleted) {
    redirect("/dashboard");
  }

  const [faculties, levels, allDepartments] = await Promise.all([
    getActiveFaculties(),
    getActiveLevels(),
    db
      .select({
        id: departments.id,
        name: departments.name,
        code: departments.code,
        facultyId: departments.facultyId,
      })
      .from(departments)
      .where(eq(departments.isActive, true)),
  ]);

  // If no academic data exists yet, show a clear message
  if (faculties.length === 0) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="max-w-md text-center">
          <h1 className="text-xl font-semibold">Academic structure not ready</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            The platform administrator needs to seed the academic structure (faculties
            and departments) before students can complete onboarding. Please try again
            later or contact support.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <OnboardingForm
        faculties={faculties}
        departments={allDepartments}
        levels={levels}
      />
    </div>
  );
}
