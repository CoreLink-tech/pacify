"use server";

import { requireUser } from "@/lib/auth/get-current-user";
import { hasActiveSubscription } from "@/lib/auth/subscription";
import { checkPracticeAnswer } from "@/services/cbt";
import { rateLimit } from "@/lib/security/rate-limit";

export type CheckPracticeResult =
  | { success: true; isCorrect: boolean; correctOptionId: string; explanation: string | null }
  | { success: false; error: string };

export async function checkPracticeAnswerAction(payload: {
  topicId: string;
  questionId: string;
  optionId: string;
}): Promise<CheckPracticeResult> {
  const user = await requireUser();
  const entitled = await hasActiveSubscription(user.id);
  if (!entitled) {
    return { success: false, error: "Active subscription required." };
  }

  const rl = await rateLimit({
    key: `practice-check:${user.id}`,
    limit: 300,
    windowMs: 15 * 60 * 1000,
  });
  if (!rl.ok) {
    return { success: false, error: "Too many checks. Please wait a moment." };
  }

  const result = await checkPracticeAnswer({
    topicId: payload.topicId,
    questionId: payload.questionId,
    optionId: payload.optionId,
  });

  if (!result.ok) {
    return { success: false, error: result.error };
  }

  return {
    success: true,
    isCorrect: result.isCorrect,
    correctOptionId: result.correctOptionId,
    explanation: result.explanation,
  };
}
