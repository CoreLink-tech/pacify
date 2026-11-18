import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, XCircle, MinusCircle, ArrowLeft } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/get-current-user";
import { getAttemptResult } from "@/services/cbt";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils/cn";

type Props = { params: Promise<{ attemptId: string }> };

export default async function PracticeResultPage({ params }: Props) {
  const { attemptId } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");

  const data = await getAttemptResult(attemptId, user.id);
  if (!data) notFound();

  const { attempt, details } = data;
  const minutes = Math.floor((attempt.timeSpentSeconds ?? 0) / 60);
  const seconds = (attempt.timeSpentSeconds ?? 0) % 60;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <Link
        href={attempt.topicId ? `/topics/${attempt.topicId}` : "/courses"}
        className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to topic
      </Link>

      <h1 className="mb-6 text-2xl font-semibold tracking-tight">Practice result</h1>

      {/* Score summary */}
      <div className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Score
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold text-primary">
              {attempt.scorePercentage}%
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Correct
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold text-success">
              {attempt.correctCount}/{attempt.totalQuestions}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Incorrect
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{attempt.incorrectCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Time spent
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">
              {minutes}m {seconds}s
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Per-question review */}
      <h2 className="mb-3 text-sm font-medium text-muted-foreground">
        Question review
      </h2>
      <div className="space-y-4">
        {details.map((d, idx) => (
          <Card key={d.questionId}>
            <CardContent className="pt-5">
              <div className="mb-3 flex items-start gap-2">
                {d.isCorrect === true && (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" />
                )}
                {d.isCorrect === false && (
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
                )}
                {d.isCorrect === null && (
                  <MinusCircle className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
                )}
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    Question {idx + 1}
                    {d.isCorrect === null && " · Unanswered"}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed">{d.questionText}</p>
                </div>
              </div>

              <ul className="ml-7 space-y-1.5">
                {d.options.map((opt) => {
                  const isSelected = d.selectedOptionId === opt.id;
                  const isRight = opt.isCorrect;
                  return (
                    <li
                      key={opt.id}
                      className={cn(
                        "rounded-md px-3 py-2 text-sm",
                        isRight && "bg-primary-subtle text-primary",
                        isSelected && !isRight && "bg-red-50 text-destructive"
                      )}
                    >
                      {opt.optionText}
                      {isRight && (
                        <Badge variant="success" className="ml-2">
                          Correct
                        </Badge>
                      )}
                      {isSelected && !isRight && (
                        <Badge variant="destructive" className="ml-2">
                          Your answer
                        </Badge>
                      )}
                    </li>
                  );
                })}
              </ul>

              {d.explanation && (
                <div className="ml-7 mt-3 rounded-md border border-border bg-secondary/50 px-3 py-2 text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">Explanation: </span>
                  {d.explanation}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        {attempt.topicId && (
          <Link href={`/practice/${attempt.topicId}`}>
            <Button>Practice again</Button>
          </Link>
        )}
        {attempt.topicId && (
          <Link href={`/topics/${attempt.topicId}`}>
            <Button variant="outline">Back to topic</Button>
          </Link>
        )}
      </div>
    </div>
  );
}
