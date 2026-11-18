"use client";

import { useTransition } from "react";
import { CheckCircle2 } from "lucide-react";
import { markCompleteAction } from "@/app/(student)/actions/progress";
import { Button } from "@/components/ui/button";

export function MarkCompleteButton({
  topicId,
  courseId,
  isCompleted,
}: {
  topicId: string;
  courseId: string;
  isCompleted: boolean;
}) {
  const [isPending, startTransition] = useTransition();

  if (isCompleted) {
    return (
      <div className="flex items-center gap-2 rounded-md bg-primary-subtle px-3 py-2 text-sm font-medium text-primary">
        <CheckCircle2 className="h-4 w-4" />
        Completed
      </div>
    );
  }

  return (
    <Button
      size="sm"
      disabled={isPending}
      onClick={() => {
        startTransition(async () => {
          await markCompleteAction(topicId, courseId);
        });
      }}
    >
      {isPending ? "Saving…" : "Mark as completed"}
    </Button>
  );
}
