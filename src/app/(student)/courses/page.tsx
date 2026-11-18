import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/get-current-user";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function CoursesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  if (!user.onboardingCompleted) redirect("/onboarding");

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">Course library</h1>
      <Card>
        <CardHeader>
          <CardTitle>Courses for your department</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Course listing, topic navigation and lecture summaries will be implemented
            in the Learning Environment phase. Courses will be filtered by your faculty,
            department, level and active semester.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
