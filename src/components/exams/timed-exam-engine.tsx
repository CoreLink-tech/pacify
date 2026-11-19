"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Clock, Flag } from "lucide-react";
import { submitExamAction } from "@/app/(student)/actions/exams";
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
  attemptId: string;
  examTitle: string;
  questions: Question[];
  deadlineAtIso: string;
  startedAtIso: string;
};

function formatRemaining(ms: number) {
  if (ms <= 0) return "0:00";
  const totalSec = Math.floor(ms / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function TimedExamEngine({
  attemptId,
  examTitle,
  questions,
  deadlineAtIso,
}: Props) {
  const router = useRouter();
  const deadline = useRef(new Date(deadlineAtIso).getTime()).current;
  const [remainingMs, setRemainingMs] = useState(() =>
    Math.max(0, deadline - Date.now())
  );
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const submittedRef = useRef(false);

  const total = questions.length;
  const q = questions[current];
  const answeredCount = Object.keys(answers).length;

  const doSubmit = useCallback(
    (auto: boolean) => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      startTransition(async () => {
        const result = await submitExamAction({
          attemptId,
          answers,
          auto,
        });
        if (result.error) {
          submittedRef.current = false;
          setError(result.error);
          setConfirmSubmit(false);
          return;
        }
        router.push(`/exams/result/${result.attemptId ?? attemptId}`);
      });
    },
    [attemptId, answers, router]
  );

  // Server-authoritative countdown
  useEffect(() => {
    const tick = () => {
      const left = deadline - Date.now();
      setRemainingMs(Math.max(0, left));
      if (left <= 0 && !submittedRef.current) {
        doSubmit(true);
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [deadline, doSubmit]);

  const urgent = remainingMs <= 5 * 60 * 1000;

  if (total === 0) {
    return (
      <p className="text-center text-sm text-muted-foreground">
        No questions in this examination.
      </p>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Timed examination
          </p>
          <h1 className="text-lg font-semibold">{examTitle}</h1>
        </div>
        <div
          className={cn(
            "flex items-center gap-2 rounded-md px-3 py-1.5 font-mono text-sm font-semibold",
            urgent
              ? "bg-red-50 text-destructive"
              : "bg-secondary text-foreground"
          )}
        >
          <Clock className="h-4 w-4" />
          {formatRemaining(remainingMs)}
        </div>
      </div>

      <div className="mb-4 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
        <div
          className="h-full bg-primary transition-all"
          style={{ width: `${((current + 1) / total) * 100}%` }}
        />
      </div>

      <div className="rounded-lg border border-border bg-card p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between text-sm text-muted-foreground">
          <span>
            Question {current + 1} of {total}
          </span>
          <span>
            {answeredCount}/{total} answered
          </span>
        </div>

        <p className="mb-6 text-[15px] leading-relaxed">{q.questionText}</p>

        <div className="space-y-2">
          {q.options.map((opt, idx) => {
            const selected = answers[q.id] === opt.id;
            const label = String.fromCharCode(65 + idx);
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() =>
                  setAnswers((prev) => ({ ...prev, [q.id]: opt.id }))
                }
                className={cn(
                  "flex w-full items-start gap-3 rounded-md border px-3 py-3 text-left text-sm transition-colors",
                  selected
                    ? "border-primary bg-primary-subtle"
                    : "border-border hover:bg-secondary/60"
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
                <span className="pt-0.5">{opt.optionText}</span>
              </button>
            );
          })}
        </div>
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
            onClick={() => setCurrent((c) => Math.min(total - 1, c + 1))}
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </Button>
        ) : (
          <Button size="sm" onClick={() => setConfirmSubmit(true)}>
            <Flag className="h-4 w-4" />
            Submit exam
          </Button>
        )}
      </div>

      <div className="mt-6 flex flex-wrap gap-1.5">
        {questions.map((item, i) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setCurrent(i)}
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded text-xs font-medium",
              i === current && "ring-2 ring-primary ring-offset-1",
              answers[item.id]
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-muted-foreground"
            )}
          >
            {i + 1}
          </button>
        ))}
      </div>

      {confirmSubmit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-lg border border-border bg-card p-5 shadow-lg">
            <h2 className="font-semibold">Submit examination?</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              You answered {answeredCount} of {total}. Unanswered questions will
              score zero.
            </p>
            {error && (
              <p className="mt-2 text-sm text-destructive">{error}</p>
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
              <Button
                size="sm"
                disabled={isPending}
                onClick={() => doSubmit(false)}
              >
                {isPending ? "Submitting…" : "Confirm submit"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
