"use client";

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Flag } from "lucide-react";
import { submitPracticeAction } from "@/app/(student)/actions/cbt";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

type Option = { id: string; optionText: string; order: number };
type Question = {
  id: string;
  questionText: string;
  difficulty: string | null;
  options: Option[];
};

type Props = {
  topicId: string;
  courseId: string | null;
  topicTitle: string;
  courseCode: string;
  questions: Question[];
};

export function PracticeEngine({
  topicId,
  courseId,
  topicTitle,
  courseCode,
  questions,
}: Props) {
  const router = useRouter();
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [startedAt] = useState(() => Date.now());
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const total = questions.length;
  const q = questions[current];
  const answeredCount = Object.keys(answers).length;

  const selectOption = useCallback((questionId: string, optionId: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: optionId }));
  }, []);

  const handleSubmit = () => {
    setError(null);
    startTransition(async () => {
      const timeSpentSeconds = Math.floor((Date.now() - startedAt) / 1000);
      const result = await submitPracticeAction({
        topicId,
        courseId,
        questionIds: questions.map((x) => x.id),
        answers,
        timeSpentSeconds,
      });

      if (!result.success) {
        setError(result.error);
        setConfirmSubmit(false);
        return;
      }

      router.push(`/practice/result/${result.attemptId}`);
    });
  };

  if (total === 0) {
    return (
      <div className="rounded-lg border border-border bg-card p-8 text-center text-sm text-muted-foreground">
        No practice questions available for this topic yet.
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      {/* Header */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {courseCode} · Practice
          </p>
          <h1 className="text-lg font-semibold">{topicTitle}</h1>
        </div>
        <div className="text-sm text-muted-foreground">
          {answeredCount}/{total} answered
        </div>
      </div>

      {/* Progress bar */}
      <div className="mb-6 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
        <div
          className="h-full bg-primary transition-all"
          style={{ width: `${((current + 1) / total) * 100}%` }}
        />
      </div>

      {/* Question card */}
      <div className="rounded-lg border border-border bg-card p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <span className="text-sm font-medium text-muted-foreground">
            Question {current + 1} of {total}
          </span>
          {q.difficulty && (
            <span className="rounded bg-secondary px-2 py-0.5 text-xs text-muted-foreground">
              {q.difficulty}
            </span>
          )}
        </div>

        <p className="mb-6 text-[15px] leading-relaxed text-foreground">
          {q.questionText}
        </p>

        <div className="space-y-2">
          {q.options.map((opt, idx) => {
            const selected = answers[q.id] === opt.id;
            const label = String.fromCharCode(65 + idx); // A, B, C...
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => selectOption(q.id, opt.id)}
                className={cn(
                  "flex w-full items-start gap-3 rounded-md border px-3 py-3 text-left text-sm transition-colors",
                  selected
                    ? "border-primary bg-primary-subtle text-foreground"
                    : "border-border bg-card hover:bg-secondary/60"
                )}
              >
                <span
                  className={cn(
                    "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                    selected
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-muted-foreground"
                  )}
                >
                  {label}
                </span>
                <span className="pt-0.5 leading-snug">{opt.optionText}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Navigation */}
      <div className="mt-4 flex items-center justify-between gap-3">
        <Button
          variant="outline"
          size="sm"
          disabled={current === 0}
          onClick={() => setCurrent((c) => Math.max(0, c - 1))}
        >
          <ChevronLeft className="h-4 w-4" />
          Previous
        </Button>

        {current < total - 1 ? (
          <Button
            size="sm"
            onClick={() => setCurrent((c) => Math.min(total - 1, c + 1))}
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </Button>
        ) : (
          <Button size="sm" onClick={() => setConfirmSubmit(true)}>
            <Flag className="h-4 w-4" />
            Submit
          </Button>
        )}
      </div>

      {/* Question palette */}
      <div className="mt-6">
        <p className="mb-2 text-xs font-medium text-muted-foreground">
          Jump to question
        </p>
        <div className="flex flex-wrap gap-1.5">
          {questions.map((item, i) => {
            const isAnswered = !!answers[item.id];
            const isCurrent = i === current;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setCurrent(i)}
                className={cn(
                  "flex h-8 w-8 items-center justify-center rounded text-xs font-medium transition-colors",
                  isCurrent && "ring-2 ring-primary ring-offset-1",
                  isAnswered
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-muted-foreground hover:bg-secondary/80"
                )}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
      </div>

      {/* Confirm submit modal */}
      {confirmSubmit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-lg border border-border bg-card p-5 shadow-lg">
            <h2 className="text-base font-semibold">Submit practice?</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              You have answered {answeredCount} of {total} questions.
              {answeredCount < total && (
                <span className="block mt-1 text-amber-700">
                  {total - answeredCount} question(s) will be marked unanswered.
                </span>
              )}
            </p>
            {error && (
              <p className="mt-2 rounded-md bg-red-50 px-3 py-2 text-sm text-destructive">
                {error}
              </p>
            )}
            <div className="mt-4 flex justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={isPending}
                onClick={() => setConfirmSubmit(false)}
              >
                Review
              </Button>
              <Button size="sm" disabled={isPending} onClick={handleSubmit}>
                {isPending ? "Submitting…" : "Confirm submit"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
