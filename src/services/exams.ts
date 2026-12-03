import { eq, and, asc, desc, inArray, count } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  examinations,
  examinationQuestions,
  examinationAttempts,
  examinationAttemptAnswers,
  questions,
  questionOptions,
  courses,
} from "@/database/schema";
import { createId } from "@/lib/utils/id";

export async function listPublishedExams() {
  return db
    .select({
      id: examinations.id,
      title: examinations.title,
      durationMinutes: examinations.durationMinutes,
      totalQuestions: examinations.totalQuestions,
      passingScore: examinations.passingScore,
      maxAttempts: examinations.maxAttempts,
      courseCode: courses.code,
      courseTitle: courses.title,
      courseId: examinations.courseId,
    })
    .from(examinations)
    .leftJoin(courses, eq(examinations.courseId, courses.id))
    .where(eq(examinations.status, "PUBLISHED"))
    .orderBy(asc(examinations.title));
}

export async function getExamination(examId: string) {
  const [exam] = await db
    .select({
      id: examinations.id,
      title: examinations.title,
      instructions: examinations.instructions,
      durationMinutes: examinations.durationMinutes,
      totalQuestions: examinations.totalQuestions,
      passingScore: examinations.passingScore,
      maxAttempts: examinations.maxAttempts,
      status: examinations.status,
      courseId: examinations.courseId,
      courseCode: courses.code,
      courseTitle: courses.title,
      availableFrom: examinations.availableFrom,
      availableUntil: examinations.availableUntil,
    })
    .from(examinations)
    .leftJoin(courses, eq(examinations.courseId, courses.id))
    .where(eq(examinations.id, examId))
    .limit(1);
  return exam ?? null;
}

export async function countUserAttempts(userId: string, examId: string) {
  const [row] = await db
    .select({ value: count() })
    .from(examinationAttempts)
    .where(
      and(
        eq(examinationAttempts.userId, userId),
        eq(examinationAttempts.examinationId, examId)
      )
    );
  return row?.value ?? 0;
}

export async function getInProgressAttempt(userId: string, examId: string) {
  const [row] = await db
    .select()
    .from(examinationAttempts)
    .where(
      and(
        eq(examinationAttempts.userId, userId),
        eq(examinationAttempts.examinationId, examId),
        eq(examinationAttempts.status, "IN_PROGRESS")
      )
    )
    .limit(1);
  return row ?? null;
}

/** Questions for an in-progress attempt — no isCorrect exposed */
export async function getExamQuestionsForAttempt(examId: string) {
  const links = await db
    .select({
      questionId: examinationQuestions.questionId,
      order: examinationQuestions.order,
    })
    .from(examinationQuestions)
    .where(eq(examinationQuestions.examinationId, examId))
    .orderBy(asc(examinationQuestions.order));

  if (links.length === 0) return [];

  const qIds = links.map((l) => l.questionId);
  const qRows = await db
    .select({
      id: questions.id,
      questionText: questions.questionText,
      difficulty: questions.difficulty,
    })
    .from(questions)
    .where(inArray(questions.id, qIds));

  const options = await db
    .select({
      id: questionOptions.id,
      questionId: questionOptions.questionId,
      optionText: questionOptions.optionText,
      order: questionOptions.order,
    })
    .from(questionOptions)
    .where(inArray(questionOptions.questionId, qIds))
    .orderBy(asc(questionOptions.order));

  return links.map((link) => {
    const q = qRows.find((x) => x.id === link.questionId)!;
    return {
      id: q.id,
      questionText: q.questionText,
      difficulty: q.difficulty,
      order: link.order,
      options: options
        .filter((o) => o.questionId === q.id)
        .map((o) => ({ id: o.id, optionText: o.optionText, order: o.order })),
    };
  });
}

/**
 * Start a timed attempt. Server sets startedAt and deadlineAt.
 */
export async function startExamAttempt(params: {
  userId: string;
  examId: string;
}) {
  const exam = await getExamination(params.examId);
  if (!exam || exam.status !== "PUBLISHED") {
    throw new Error("EXAM_NOT_AVAILABLE");
  }

  const now = new Date();
  if (exam.availableFrom && now < exam.availableFrom) {
    throw new Error("EXAM_NOT_YET_OPEN");
  }
  if (exam.availableUntil && now > exam.availableUntil) {
    throw new Error("EXAM_CLOSED");
  }

  const existing = await getInProgressAttempt(params.userId, params.examId);
  if (existing) {
    // Resume if still within deadline
    if (existing.deadlineAt > now) {
      return existing;
    }
    // Mark expired
    await db
      .update(examinationAttempts)
      .set({ status: "EXPIRED", submittedAt: now })
      .where(eq(examinationAttempts.id, existing.id));
  }

  const attempts = await countUserAttempts(params.userId, params.examId);
  // maxAttempts 0 = unlimited
  const max = exam.maxAttempts ?? 1;
  if (max > 0 && attempts >= max) {
    throw new Error("MAX_ATTEMPTS");
  }

  const deadlineAt = new Date(
    now.getTime() + exam.durationMinutes * 60 * 1000
  );

  const [attempt] = await db
    .insert(examinationAttempts)
    .values({
      id: createId("examatt"),
      examinationId: params.examId,
      userId: params.userId,
      status: "IN_PROGRESS",
      startedAt: now,
      deadlineAt,
      totalQuestions: exam.totalQuestions,
    })
    .returning();

  return attempt;
}

export async function submitExamAttempt(params: {
  attemptId: string;
  userId: string;
  answers: Record<string, string>;
  auto?: boolean;
}) {
  const [attempt] = await db
    .select()
    .from(examinationAttempts)
    .where(
      and(
        eq(examinationAttempts.id, params.attemptId),
        eq(examinationAttempts.userId, params.userId)
      )
    )
    .limit(1);

  if (!attempt) throw new Error("ATTEMPT_NOT_FOUND");
  if (attempt.status !== "IN_PROGRESS") {
    throw new Error("ALREADY_SUBMITTED");
  }

  const now = new Date();
  const pastDeadline = now > attempt.deadlineAt;
  const status = params.auto || pastDeadline ? "AUTO_SUBMITTED" : "SUBMITTED";

  // Load question IDs for this exam
  const links = await db
    .select({ questionId: examinationQuestions.questionId })
    .from(examinationQuestions)
    .where(eq(examinationQuestions.examinationId, attempt.examinationId));

  const qIds = links.map((l) => l.questionId);

  const correctRows =
    qIds.length > 0
      ? await db
          .select({
            questionId: questionOptions.questionId,
            optionId: questionOptions.id,
          })
          .from(questionOptions)
          .where(
            and(
              inArray(questionOptions.questionId, qIds),
              eq(questionOptions.isCorrect, true)
            )
          )
      : [];

  const correctMap = new Map(correctRows.map((r) => [r.questionId, r.optionId]));

  let correctCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;

  const graded: {
    questionId: string;
    selectedOptionId: string | null;
    isCorrect: boolean | null;
  }[] = [];

  for (const qId of qIds) {
    const selected = params.answers[qId] ?? null;
    const correctOpt = correctMap.get(qId) ?? null;
    if (!selected) {
      unansweredCount++;
      graded.push({
        questionId: qId,
        selectedOptionId: null,
        isCorrect: null,
      });
    } else if (correctOpt && selected === correctOpt) {
      correctCount++;
      graded.push({
        questionId: qId,
        selectedOptionId: selected,
        isCorrect: true,
      });
    } else {
      incorrectCount++;
      graded.push({
        questionId: qId,
        selectedOptionId: selected,
        isCorrect: false,
      });
    }
  }

  const total = qIds.length || attempt.totalQuestions;
  const percentage =
    total > 0 ? Math.round((correctCount / total) * 1000) / 10 : 0;
  const timeSpentSeconds = Math.max(
    0,
    Math.floor((now.getTime() - attempt.startedAt.getTime()) / 1000)
  );

  await db
    .update(examinationAttempts)
    .set({
      status,
      submittedAt: now,
      correctCount,
      incorrectCount,
      unansweredCount,
      score: correctCount,
      percentage,
      timeSpentSeconds,
    })
    .where(eq(examinationAttempts.id, attempt.id));

  if (graded.length > 0) {
    await db.insert(examinationAttemptAnswers).values(
      graded.map((g) => ({
        id: createId("eans"),
        attemptId: attempt.id,
        questionId: g.questionId,
        selectedOptionId: g.selectedOptionId,
        isCorrect: g.isCorrect,
        answeredAt: g.selectedOptionId ? now : null,
      }))
    );
  }

  return {
    attemptId: attempt.id,
    status,
    percentage,
    correctCount,
    totalQuestions: total,
  };
}

export async function getExamAttemptResult(
  attemptId: string,
  userId: string
) {
  const [attempt] = await db
    .select()
    .from(examinationAttempts)
    .where(
      and(
        eq(examinationAttempts.id, attemptId),
        eq(examinationAttempts.userId, userId)
      )
    )
    .limit(1);

  if (!attempt) return null;

  const exam = await getExamination(attempt.examinationId);
  return { attempt, exam };
}

export async function getUserExamHistory(userId: string) {
  return db
    .select({
      id: examinationAttempts.id,
      status: examinationAttempts.status,
      percentage: examinationAttempts.percentage,
      correctCount: examinationAttempts.correctCount,
      totalQuestions: examinationAttempts.totalQuestions,
      submittedAt: examinationAttempts.submittedAt,
      startedAt: examinationAttempts.startedAt,
      examTitle: examinations.title,
      examId: examinations.id,
    })
    .from(examinationAttempts)
    .innerJoin(
      examinations,
      eq(examinationAttempts.examinationId, examinations.id)
    )
    .where(eq(examinationAttempts.userId, userId))
    .orderBy(desc(examinationAttempts.startedAt))
    .limit(20);
}

/** Seed helper: create a published exam from existing course questions */
export async function createExamFromCourseQuestions(params: {
  title: string;
  courseId: string;
  durationMinutes: number;
  questionIds: string[];
  instructions?: string;
  maxAttempts?: number;
  createdBy?: string | null;
}) {
  const id = createId("exam");
  await db.insert(examinations).values({
    id,
    title: params.title,
    courseId: params.courseId,
    instructions:
      params.instructions ??
      "Answer all questions. Time starts when you begin. Auto-submit when time runs out.",
    durationMinutes: params.durationMinutes,
    totalQuestions: params.questionIds.length,
    passingScore: 50,
    maxAttempts: params.maxAttempts ?? 3,
    status: "PUBLISHED",
    createdBy: params.createdBy ?? null,
  });

  for (let i = 0; i < params.questionIds.length; i++) {
    await db.insert(examinationQuestions).values({
      id: createId("eq"),
      examinationId: id,
      questionId: params.questionIds[i],
      order: i + 1,
    });
  }

  return id;
}
