import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/get-current-user";
import { hasActiveSubscription } from "@/lib/auth/subscription";
import {
  getExamination,
  countUserAttempts,
  getInProgressAttempt,
} from "@/services/exams";
import { StartExamButton } from "@/components/exams/start-exam-button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

type Props = { params: Promise<{ examId: string }> };

export default async function ExamDetailPage({ params }: Props) {
  const { examId } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  if (!user.onboardingCompleted) redirect("/onboarding");

  const entitled = await hasActiveSubscription(user.id);
  if (!entitled) redirect("/subscription");

  const exam = await getExamination(examId);
  if (!exam || exam.status !== "PUBLISHED") notFound();

  const [attempts, inProgress] = await Promise.all([
    countUserAttempts(user.id, examId),
    getInProgressAttempt(user.id, examId),
  ]);
  const max = exam.maxAttempts ?? 1;
  const canStart = max <= 0 || attempts < max || !!inProgress;

  return (
    <div className="mx-auto max-w-lg px-4 py-8 sm:px-6">
      <Link
        href="/exams"
        className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        All exams
      </Link>

      <Card>
        <CardHeader>
          <CardTitle>{exam.title}</CardTitle>
          <p className="text-sm text-muted-foreground">
            {[exam.courseCode, exam.courseTitle].filter(Boolean).join(" — ")}
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-muted-foreground">Duration</dt>
              <dd className="font-medium">{exam.durationMinutes} minutes</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Questions</dt>
              <dd className="font-medium">{exam.totalQuestions}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Passing score</dt>
              <dd className="font-medium">
                {exam.passingScore != null ? `${exam.passingScore}%` : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Attempts used</dt>
              <dd className="font-medium">
                {max > 0 ? `${attempts} / ${max}` : `${attempts} · unlimited`}
              </dd>
            </div>
          </dl>

          {exam.instructions && (
            <div className="rounded-md border border-border bg-secondary/40 p-3 text-sm text-muted-foreground">
              {exam.instructions}
            </div>
          )}

          <p className="text-xs text-muted-foreground">
            Time is controlled by the server. When the timer reaches zero, your answers
            are submitted automatically.
          </p>

          {inProgress ? (
            <Link href={`/exams/attempt/${inProgress.id}`}>
              <Button className="w-full">Resume in-progress exam</Button>
            </Link>
          ) : canStart ? (
            <StartExamButton examId={examId} />
          ) : (
            <Button className="w-full" disabled>
              No attempts remaining
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
