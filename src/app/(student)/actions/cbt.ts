"use server";

import { requireUser } from "@/lib/auth/get-current-user";
import { hasActiveSubscription } from "@/lib/auth/subscription";
import {
  getPracticeQuestions,
  getTopicMeta,
  submitPracticeAttempt,
} from "@/services/cbt";
import { PRACTICE_LIMIT, filterAnswers } from "@/lib/mobile/practice";

export type SubmitResult =
  | { success: true; attemptId: string; scorePercentage: number }
  | { success: false; error: string };

/**
 * Web practice submit. Mirrors the mobile route:
 * - topic must exist
 * - courseId comes from the topic, not the client
 * - question ID set is re-derived on the server (PRACTICE_LIMIT)
 * - answers outside that set are dropped
 */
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

  const topic = await getTopicMeta(payload.topicId);
  if (!topic) {
    return { success: false, error: "Topic not found." };
  }

  const questions = await getPracticeQuestions(payload.topicId, PRACTICE_LIMIT);
  if (questions.length === 0) {
    return { success: false, error: "No questions to submit." };
  }
  const questionIds = questions.map((q) => q.id);
  const answers = filterAnswers(payload.answers ?? {}, questionIds);

  try {
    const result = await submitPracticeAttempt({
      userId: user.id,
      topicId: payload.topicId,
      courseId: topic.courseId,
      answers,
      questionIds,
      timeSpentSeconds: Math.max(0, Math.floor(payload.timeSpentSeconds || 0)),
    });

    return {
      success: true,
      attemptId: result.attemptId,
      scorePercentage: result.percentage,
    };
  } catch (err) {
    console.error("CBT submit error:", err);
    return { success: false, error: "Failed to submit attempt. Please try again." };
  }
}
