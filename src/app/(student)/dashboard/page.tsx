import { redirect } from "next/navigation";
import Link from "next/link";
import {
  BookOpen,
  ClipboardList,
  Timer,
  CreditCard,
  ChevronRight,
  CheckCircle2,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth/get-current-user";
import { hasActiveSubscription } from "@/lib/auth/subscription";
import { getStudentCourses, getRecentProgress } from "@/services/learning";
import { db } from "@/lib/db";
import { faculties, departments, academicLevels } from "@/database/schema";
import { eq } from "drizzle-orm";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default async function StudentDashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  if (!user.onboardingCompleted) redirect("/onboarding");

  const displayName =
    [user.firstName, user.lastName].filter(Boolean).join(" ") || "Student";

  const [faculty, department, level, entitled, courses, recent] =
    await Promise.all([
      user.facultyId
        ? db.query.faculties
            ? db
                .select()
                .from(faculties)
                .where(eq(faculties.id, user.facultyId))
                .limit(1)
                .then((r) => r[0] ?? null)
            : null
        : null,
      user.departmentId
        ? db
            .select()
            .from(departments)
            .where(eq(departments.id, user.departmentId))
            .limit(1)
            .then((r) => r[0] ?? null)
        : null,
      user.levelId
        ? db
            .select()
            .from(academicLevels)
            .where(eq(academicLevels.id, user.levelId))
            .limit(1)
            .then((r) => r[0] ?? null)
        : null,
      hasActiveSubscription(user.id),
      hasActiveSubscription(user.id).then((ok) =>
        ok
          ? getStudentCourses({
              facultyId: user.facultyId,
              departmentId: user.departmentId,
              levelId: user.levelId,
            })
          : Promise.resolve([])
      ),
      getRecentProgress(user.id, 5),
    ]);

  // Fix faculty fetch without relying on query API
  const facultyRow = user.facultyId
    ? (
        await db
          .select()
          .from(faculties)
          .where(eq(faculties.id, user.facultyId))
          .limit(1)
      )[0]
    : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight">
          Welcome back, {displayName}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {[facultyRow?.name, department?.name, level?.name]
            .filter(Boolean)
            .join(" · ") || "Academic profile"}
        </p>
      </div>

      {!entitled && (
        <div className="mb-6 rounded-lg border border-warning/30 bg-amber-50 px-4 py-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-amber-900">
                Subscription required
              </p>
              <p className="text-sm text-amber-800">
                Activate your semester access with a ₦6,000 activation code to unlock
                courses, practice questions and mock examinations.
              </p>
            </div>
            <Link href="/subscription">
              <Button size="sm">Activate access</Button>
            </Link>
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Available courses
            </CardTitle>
            <BookOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">
              {entitled ? courses.length : "—"}
            </p>
            <p className="text-xs text-muted-foreground">
              {entitled ? "For your department" : "Requires subscription"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Topics completed
            </CardTitle>
            <ClipboardList className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">
              {recent.filter((r) => r.isCompleted).length}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              CBT attempts
            </CardTitle>
            <Timer className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">0</p>
            <p className="text-xs text-muted-foreground">Coming in next phase</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Subscription
            </CardTitle>
            <CreditCard className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p
              className={`text-2xl font-semibold ${
                entitled ? "text-success" : "text-muted-foreground"
              }`}
            >
              {entitled ? "Active" : "Inactive"}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Continue learning</CardTitle>
              <CardDescription>Recently accessed topics</CardDescription>
            </div>
            <Link href="/courses">
              <Button variant="ghost" size="sm">
                All courses
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {recent.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {entitled
                  ? "Open a course to start studying. Your recent topics will appear here."
                  : "Activate your subscription to access lecture summaries."}
              </p>
            ) : (
              <ul className="space-y-2">
                {recent.map((item) => (
                  <li key={item.topicId}>
                    <Link
                      href={`/topics/${item.topicId}`}
                      className="flex items-center gap-3 rounded-md px-2 py-2 hover:bg-secondary"
                    >
                      {item.isCompleted ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                      ) : (
                        <BookOpen className="h-4 w-4 shrink-0 text-muted-foreground" />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {item.topicTitle}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {item.courseCode}
                        </p>
                      </div>
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Your courses</CardTitle>
            <CardDescription>
              {entitled
                ? `${courses.length} course${courses.length === 1 ? "" : "s"} available`
                : "Requires active subscription"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!entitled ? (
              <p className="text-sm text-muted-foreground">
                Activate access to see courses for your department.
              </p>
            ) : courses.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No courses published for your department yet.
              </p>
            ) : (
              <ul className="space-y-2">
                {courses.slice(0, 5).map((c) => (
                  <li key={c.id}>
                    <Link
                      href={`/courses/${c.id}`}
                      className="flex items-center gap-3 rounded-md px-2 py-2 hover:bg-secondary"
                    >
                      <span className="rounded bg-secondary px-1.5 py-0.5 font-mono text-xs">
                        {c.code}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-sm font-medium">
                        {c.title}
                      </span>
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
