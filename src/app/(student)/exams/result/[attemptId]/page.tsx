import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/get-current-user";
import { getExamAttemptResult } from "@/services/exams";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

type Props = { params: Promise<{ attemptId: string }> };

export default async function ExamResultPage({ params }: Props) {
  const { attemptId } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");

  const data = await getExamAttemptResult(attemptId, user.id);
  if (!data) notFound();

  const { attempt, exam } = data;
  if (attempt.status === "IN_PROGRESS") {
    redirect(`/exams/attempt/${attemptId}`);
  }

  const passed =
    exam?.passingScore != null &&
    (attempt.percentage ?? 0) >= exam.passingScore;

  const minutes = Math.floor((attempt.timeSpentSeconds ?? 0) / 60);
  const seconds = (attempt.timeSpentSeconds ?? 0) % 60;

  return (
    <div className="mx-auto max-w-lg px-4 py-8 sm:px-6">
      <Link
        href="/exams"
        className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        All exams
      </Link>

      <h1 className="mb-2 text-2xl font-semibold tracking-tight">Exam result</h1>
      <p className="mb-6 text-sm text-muted-foreground">{exam?.title}</p>

      <div className="mb-6 grid grid-cols-2 gap-3">
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Score
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold text-primary">
              {attempt.percentage ?? 0}%
            </p>
            {exam?.passingScore != null && (
              <Badge variant={passed ? "success" : "destructive"} className="mt-1">
                {passed ? "Passed" : "Below pass mark"}
              </Badge>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Correct
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">
              {attempt.correctCount}/{attempt.totalQuestions}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm font-medium">
              {attempt.status === "AUTO_SUBMITTED"
                ? "Auto-submitted (time up)"
                : attempt.status}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Time used
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">
              {minutes}m {seconds}s
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-wrap gap-3">
        {exam && (
          <Link href={`/exams/${exam.id}`}>
            <Button variant="outline">Exam details</Button>
          </Link>
        )}
        <Link href="/exams">
          <Button>Back to exams</Button>
        </Link>
      </div>
    </div>
  );
}
