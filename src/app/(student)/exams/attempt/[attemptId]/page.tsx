import { redirect, notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/get-current-user";
import { hasActiveSubscription } from "@/lib/auth/subscription";
import {
  getExamAttemptResult,
  getExamQuestionsForAttempt,
  submitExamAttempt,
} from "@/services/exams";
import { TimedExamEngine } from "@/components/exams/timed-exam-engine";
import { db } from "@/lib/db";
import { examinationAttempts } from "@/database/schema";
import { eq, and } from "drizzle-orm";

type Props = { params: Promise<{ attemptId: string }> };

export default async function ExamAttemptPage({ params }: Props) {
  const { attemptId } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");

  const entitled = await hasActiveSubscription(user.id);
  if (!entitled) redirect("/subscription");

  const [attempt] = await db
    .select()
    .from(examinationAttempts)
    .where(
      and(
        eq(examinationAttempts.id, attemptId),
        eq(examinationAttempts.userId, user.id)
      )
    )
    .limit(1);

  if (!attempt) notFound();

  // Already finished → results
  if (attempt.status !== "IN_PROGRESS") {
    redirect(`/exams/result/${attemptId}`);
  }

  // Past deadline → auto-submit empty remaining answers
  if (new Date() > attempt.deadlineAt) {
    await submitExamAttempt({
      attemptId,
      userId: user.id,
      answers: {},
      auto: true,
    });
    redirect(`/exams/result/${attemptId}`);
  }

  const data = await getExamAttemptResult(attemptId, user.id);
  if (!data?.exam) notFound();

  const questions = await getExamQuestionsForAttempt(attempt.examinationId);

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
      <TimedExamEngine
        attemptId={attempt.id}
        examTitle={data.exam.title}
        questions={questions}
        deadlineAtIso={attempt.deadlineAt.toISOString()}
        startedAtIso={attempt.startedAt.toISOString()}
      />
    </div>
  );
}
