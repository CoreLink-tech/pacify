import { redirect } from "next/navigation";
import Link from "next/link";
import { Timer, ChevronRight } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/get-current-user";
import { hasActiveSubscription } from "@/lib/auth/subscription";
import { listPublishedExams, countUserAttempts } from "@/services/exams";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default async function ExamsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  if (!user.onboardingCompleted) redirect("/onboarding");

  const entitled = await hasActiveSubscription(user.id);
  const exams = entitled ? await listPublishedExams() : [];

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Mock examinations</h1>
        <p className="text-sm text-muted-foreground">
          Timed exams with auto-submit when time expires
        </p>
      </div>

      {!entitled && (
        <Card className="border-warning/40 bg-amber-50">
          <CardContent className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-amber-900">
              Activate your subscription to sit mock examinations.
            </p>
            <Link href="/subscription">
              <Button size="sm">Activate access</Button>
            </Link>
          </CardContent>
        </Card>
      )}

      {entitled && exams.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No published examinations yet. Check back after the academic team publishes mocks.
          </CardContent>
        </Card>
      )}

      {entitled && exams.length > 0 && (
        <div className="space-y-3">
          {await Promise.all(
            exams.map(async (exam) => {
              const attempts = await countUserAttempts(user.id, exam.id);
              const max = exam.maxAttempts ?? 1;
              const attemptsLabel =
                max > 0 ? `${attempts}/${max} attempts` : `${attempts} · unlimited`;
              return (
                <Link key={exam.id} href={`/exams/${exam.id}`}>
                  <Card className="transition-shadow hover:shadow-md">
                    <CardContent className="flex items-center gap-4 py-4">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-primary">
                        <Timer className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium">{exam.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {[exam.courseCode, `${exam.durationMinutes} min`, `${exam.totalQuestions} questions`]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </div>
                      <Badge variant="secondary">
                        {attemptsLabel}
                      </Badge>
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    </CardContent>
                  </Card>
                </Link>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
