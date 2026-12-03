"use client";

import { useCallback, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronLeft, ChevronRight, Flag, X } from "lucide-react";
import { submitPracticeAction } from "@/app/(student)/actions/cbt";
import { checkPracticeAnswerAction } from "@/app/(student)/actions/check-practice";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

type Option = { id: string; optionText: string; order: number };
type Question = {
  id: string;
  questionText: string;
  difficulty: string | null;
  options: Option[];
};

type Feedback = {
  isCorrect: boolean;
  correctOptionId: string;
  explanation: string | null;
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
  const [feedback, setFeedback] = useState<Record<string, Feedback>>({});
  const [checkError, setCheckError] = useState<string | null>(null);
  const [startedAt] = useState(() => Date.now());
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [checking, setChecking] = useState(false);

  const total = questions.length;
  const q = questions[current];
  const answeredCount = Object.keys(answers).length;
  const locked = q ? !!feedback[q.id] : false;

  const onSelect = useCallback(
    async (questionId: string, optionId: string) => {
      if (feedback[questionId] || checking) return;
      setCheckError(null);
      setChecking(true);
      try {
        const result = await checkPracticeAnswerAction({
          topicId,
          questionId,
          optionId,
        });
        if (!result.success) {
          setCheckError(result.error || "Could not check answer. Tap to retry.");
          return;
        }
        setAnswers((prev) => ({ ...prev, [questionId]: optionId }));
        setFeedback((prev) => ({
          ...prev,
          [questionId]: {
            isCorrect: result.isCorrect,
            correctOptionId: result.correctOptionId,
            explanation: result.explanation,
          },
        }));
      } finally {
        setChecking(false);
      }
    },
    [feedback, checking, topicId]
  );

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

  const fb = feedback[q.id];

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {courseCode} · Practice
          </p>
          <h1 className="text-lg font-semibold tracking-tight">{topicTitle}</h1>
        </div>
        <div className="text-sm text-muted-foreground">
          {answeredCount}/{total} answered
        </div>
      </div>

      <div className="mb-6 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
        <div
          className="h-full bg-primary transition-all"
          style={{ width: `${((current + 1) / total) * 100}%` }}
        />
      </div>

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
            const label = String.fromCharCode(65 + idx);
            const isCorrectOpt = fb?.correctOptionId === opt.id;
            const showCorrect = !!fb && isCorrectOpt;
            const showWrong = !!fb && selected && !fb.isCorrect;
            return (
              <button
                key={opt.id}
                type="button"
                disabled={locked || checking}
                onClick={() => onSelect(q.id, opt.id)}
                className={cn(
                  "flex w-full items-start gap-3 rounded-md border px-3 py-3 text-left text-sm transition-colors",
                  showCorrect && "border-emerald-600 bg-emerald-50",
                  showWrong && "border-red-500 bg-red-50",
                  !fb && selected && "border-primary bg-primary-subtle",
                  !fb && !selected && "border-border bg-card hover:bg-secondary/60",
                  (locked || checking) && "cursor-default"
                )}
              >
                <span
                  className={cn(
                    "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                    showCorrect && "bg-emerald-600 text-white",
                    showWrong && "bg-red-500 text-white",
                    !fb && selected && "bg-primary text-primary-foreground",
                    !fb && !selected && "bg-secondary text-muted-foreground"
                  )}
                >
                  {label}
                </span>
                <span className="flex-1 pt-0.5 leading-snug">{opt.optionText}</span>
                {showCorrect && (
                  <span className="flex items-center gap-1 text-xs font-medium text-emerald-700">
                    <Check className="h-3.5 w-3.5" /> Correct
                  </span>
                )}
                {showWrong && (
                  <span className="flex items-center gap-1 text-xs font-medium text-red-700">
                    <X className="h-3.5 w-3.5" /> Incorrect
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {checkError && (
          <p className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
            {checkError}
          </p>
        )}

        {fb && (
          <div
            className={cn(
              "mt-4 rounded-md border px-3 py-3 text-sm",
              fb.isCorrect
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-red-200 bg-red-50 text-red-900"
            )}
          >
            <p className="font-medium">
              {fb.isCorrect ? "Correct" : "Incorrect"}
            </p>
            {fb.explanation && (
              <p className="mt-1 leading-relaxed opacity-90">{fb.explanation}</p>
            )}
          </div>
        )}
      </div>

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
            disabled={!locked}
            onClick={() => setCurrent((c) => Math.min(total - 1, c + 1))}
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </Button>
        ) : (
          <Button
            size="sm"
            disabled={Object.keys(feedback).length < total}
            onClick={() => setConfirmSubmit(true)}
          >
            <Flag className="h-4 w-4" />
            Finish
          </Button>
        )}
      </div>

      <div className="mt-6">
        <p className="mb-2 text-xs font-medium text-muted-foreground">
          Jump to question
        </p>
        <div className="flex flex-wrap gap-1.5">
          {questions.map((item, i) => {
            const f = feedback[item.id];
            const isCurrent = i === current;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setCurrent(i)}
                className={cn(
                  "flex h-8 w-8 items-center justify-center rounded text-xs font-medium transition-colors",
                  isCurrent && "ring-2 ring-primary ring-offset-1",
                  f?.isCorrect && "bg-emerald-600 text-white",
                  f && !f.isCorrect && "bg-red-500 text-white",
                  !f && "bg-secondary text-muted-foreground hover:bg-secondary/80"
                )}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
      </div>

      {confirmSubmit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-lg border border-border bg-card p-5 shadow-lg">
            <h2 className="text-base font-semibold">Finish practice?</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Your answers will be recorded. You got{" "}
              {Object.values(feedback).filter((f) => f.isCorrect).length} of{" "}
              {total} correct so far.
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
                onClick={() => setConfirmSubmit(false)}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button size="sm" onClick={handleSubmit} disabled={isPending}>
                {isPending ? "Submitting…" : "Submit"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
