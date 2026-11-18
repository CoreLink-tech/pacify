"use server";

import { requireUser } from "@/lib/auth/get-current-user";
import { hasActiveSubscription } from "@/lib/auth/subscription";
import { submitPracticeAttempt } from "@/services/cbt";

export type SubmitResult =
  | { success: true; attemptId: string; scorePercentage: number }
  | { success: false; error: string };

export async function submitPracticeAction(payload: {
  topicId: string;
  courseId: string | null;
  questionIds: string[];
  answers: Record<string, string>;
  timeSpentSeconds: number;
}): Promise<SubmitResult> {
  const user = await requireUser();

  const entitled = await hasActiveSubscription(user.id);
  if (!entitled) {
    return { success: false, error: "Active subscription required." };
  }

  if (!payload.questionIds?.length) {
    return { success: false, error: "No questions to submit." };
  }

  // Basic sanity: answers keys must be subset of questionIds
  for (const key of Object.keys(payload.answers)) {
    if (!payload.questionIds.includes(key)) {
      return { success: false, error: "Invalid answer payload." };
    }
  }

  try {
    const result = await submitPracticeAttempt({
      userId: user.id,
      topicId: payload.topicId,
      courseId: payload.courseId,
      answers: payload.answers,
      questionIds: payload.questionIds,
      timeSpentSeconds: Math.max(0, Math.floor(payload.timeSpentSeconds || 0)),
    });

    return {
      success: true,
      attemptId: result.attemptId,
      scorePercentage: result.scorePercentage,
    };
  } catch (err) {
    console.error("CBT submit error:", err);
    return { success: false, error: "Failed to submit attempt. Please try again." };
  }
}
