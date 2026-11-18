import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/get-current-user";
import { db } from "@/lib/db";
import { faculties, departments, academicLevels, subscriptions, semesters } from "@/database/schema";
import { eq, and, desc } from "drizzle-orm";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BookOpen, ClipboardList, Timer, CreditCard } from "lucide-react";

export default async function StudentDashboardPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/sign-in");
  }

  if (!user.onboardingCompleted) {
    redirect("/onboarding");
  }

  const displayName =
    [user.firstName, user.lastName].filter(Boolean).join(" ") || "Student";

  // Load academic context
  const [faculty, department, level, activeSubscription] = await Promise.all([
    user.facultyId
      ? db.query.faculties.findFirst({ where: eq(faculties.id, user.facultyId) })
      : null,
    user.departmentId
      ? db.query.departments.findFirst({
          where: eq(departments.id, user.departmentId),
        })
      : null,
    user.levelId
      ? db.query.academicLevels.findFirst({
          where: eq(academicLevels.id, user.levelId),
        })
      : null,
    db.query.subscriptions.findFirst({
      where: and(
        eq(subscriptions.userId, user.id),
        eq(subscriptions.status, "ACTIVE")
      ),
      orderBy: [desc(subscriptions.activatedAt)],
    }),
  ]);

  const hasActiveSubscription = !!activeSubscription;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Welcome */}
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight">
          Welcome back, {displayName}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {[faculty?.name, department?.name, level?.name]
            .filter(Boolean)
            .join(" · ") || "Academic profile"}
        </p>
      </div>

      {/* Subscription banner */}
      {!hasActiveSubscription && (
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
              <Button size="sm" variant="default">
                Activate access
              </Button>
            </Link>
          </div>
        </div>
      )}

      {/* Overview cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Available courses
            </CardTitle>
            <BookOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">—</p>
            <p className="text-xs text-muted-foreground">
              {hasActiveSubscription ? "Loading…" : "Requires subscription"}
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
            <p className="text-2xl font-semibold">0</p>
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
                hasActiveSubscription ? "text-success" : "text-muted-foreground"
              }`}
            >
              {hasActiveSubscription ? "Active" : "Inactive"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Quick actions / continue learning */}
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Continue learning</CardTitle>
            <CardDescription>
              Resume where you left off or browse your courses.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {hasActiveSubscription ? (
              <p className="text-sm text-muted-foreground">
                Course library and progress tracking will appear here once courses are
                published for your department.
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">
                Activate your subscription to access lecture summaries and practice
                questions.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent activity</CardTitle>
            <CardDescription>Your latest CBT and study activity.</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              No activity yet. Complete a topic or take a practice test to see your
              history here.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
