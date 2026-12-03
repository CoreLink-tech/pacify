"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/get-current-user";
import { hasActiveSubscription } from "@/lib/auth/subscription";
import {
  startExamAttempt,
  submitExamAttempt,
} from "@/services/exams";
import { rateLimit } from "@/lib/security/rate-limit";

export async function startExamAction(examId: string) {
  const user = await requireUser();
  const entitled = await hasActiveSubscription(user.id);
  if (!entitled) {
    return { error: "Active subscription required." };
  }

  const rl = await rateLimit({
    key: `start-exam:${user.id}`,
    limit: 20,
    windowMs: 60 * 60 * 1000,
  });
  if (!rl.ok) {
    return { error: "Too many exam starts. Try again later." };
  }

  try {
    const attempt = await startExamAttempt({
      userId: user.id,
      examId,
    });
    redirect(`/exams/attempt/${attempt.id}`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "UNKNOWN";
    const map: Record<string, string> = {
      EXAM_NOT_AVAILABLE: "This examination is not available.",
      EXAM_NOT_YET_OPEN: "This examination is not open yet.",
      EXAM_CLOSED: "This examination has closed.",
      MAX_ATTEMPTS: "You have used all allowed attempts for this exam.",
    };
    // NEXT_REDIRECT is thrown by redirect() — rethrow
    if (msg === "NEXT_REDIRECT" || (err as { digest?: string })?.digest?.startsWith("NEXT_REDIRECT")) {
      throw err;
    }
    return { error: map[msg] ?? "Could not start examination." };
  }
}

export type SubmitExamState = {
  error?: string;
  success?: boolean;
  attemptId?: string;
};

export async function submitExamAction(payload: {
  attemptId: string;
  answers: Record<string, string>;
  auto?: boolean;
}): Promise<SubmitExamState> {
  const user = await requireUser();

  try {
    const result = await submitExamAttempt({
      attemptId: payload.attemptId,
      userId: user.id,
      answers: payload.answers,
      auto: payload.auto,
    });
    return {
      success: true,
      attemptId: result.attemptId,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "ALREADY_SUBMITTED") {
      return { success: true, attemptId: payload.attemptId };
    }
    return { error: "Failed to submit examination." };
  }
}
