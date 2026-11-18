import Link from "next/link";
import { redirect } from "next/navigation";
import { BookOpen, ChevronRight } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/get-current-user";
import { hasActiveSubscription } from "@/lib/auth/subscription";
import { getStudentCourses } from "@/services/learning";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default async function CoursesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  if (!user.onboardingCompleted) redirect("/onboarding");

  const entitled = await hasActiveSubscription(user.id);
  const courses = entitled
    ? await getStudentCourses({
        facultyId: user.facultyId,
        departmentId: user.departmentId,
        levelId: user.levelId,
      })
    : [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Course library</h1>
        <p className="text-sm text-muted-foreground">
          Courses for your faculty, department and level
        </p>
      </div>

      {!entitled && (
        <Card className="mb-6 border-warning/40 bg-amber-50">
          <CardContent className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-medium text-amber-900">Subscription required</p>
              <p className="text-sm text-amber-800">
                Activate your semester access (₦6,000) to view courses and lecture
                materials.
              </p>
            </div>
            <Link href="/subscription">
              <Button size="sm">Activate access</Button>
            </Link>
          </CardContent>
        </Card>
      )}

      {entitled && courses.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center">
            <BookOpen className="mx-auto h-10 w-10 text-muted-foreground/50" />
            <p className="mt-3 text-sm font-medium">No courses available yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Courses for your department will appear here once they are published by
              the academic team.
            </p>
          </CardContent>
        </Card>
      )}

      {entitled && courses.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <Link key={course.id} href={`/courses/${course.id}`}>
              <Card className="h-full transition-shadow hover:shadow-md">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <Badge variant="secondary" className="font-mono text-xs">
                      {course.code}
                    </Badge>
                    {course.creditUnits != null && (
                      <span className="text-xs text-muted-foreground">
                        {course.creditUnits} units
                      </span>
                    )}
                  </div>
                  <CardTitle className="text-base leading-snug">
                    {course.title}
                  </CardTitle>
                  {course.description && (
                    <CardDescription className="line-clamp-2">
                      {course.description}
                    </CardDescription>
                  )}
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>
                      {[course.departmentName, course.levelName]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                    <ChevronRight className="h-4 w-4" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
