"use client";

import { useState, useTransition } from "react";
import { startExamAction } from "@/app/(student)/actions/exams";
import { Button } from "@/components/ui/button";

export function StartExamButton({ examId }: { examId: string }) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <div className="space-y-2">
      {error && (
        <p className="text-sm text-destructive">{error}</p>
      )}
      <Button
        className="w-full"
        disabled={isPending}
        onClick={() => {
          setError(null);
          startTransition(async () => {
            const result = await startExamAction(examId);
            if (result?.error) setError(result.error);
          });
        }}
      >
        {isPending ? "Starting…" : "Start examination"}
      </Button>
    </div>
  );
}
