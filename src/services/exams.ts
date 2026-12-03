import { eq, and, asc, desc, inArray, count, or, sql } from "drizzle-orm";
import { randomBytes } from "crypto";
import { db } from "@/lib/db";
import {
  examinations,
  examinationQuestions,
  examinationAttempts,
  examinationAttemptAnswers,
  examinationAttemptQuestions,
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
      drawFromPool: examinations.drawFromPool,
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

/** Crypto-safe Fisher–Yates shuffle (in place). */
function shuffleCrypto<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const buf = randomBytes(4);
    const j = buf.readUInt32BE(0) % (i + 1);
    const tmp = arr[i]!;
    arr[i] = arr[j]!;
    arr[j] = tmp;
  }
  return arr;
}

/**
 * Pure draw helper: prefer unseen question ids, then fill from seen.
 * Returns up to `count` unique ids. Throws NOT_ENOUGH_QUESTIONS if pool too small.
 */
export function drawExamQuestionIds(
  poolIds: string[],
  unseenIds: string[],
  count: number
): string[] {
  if (poolIds.length < count) {
    throw new Error("NOT_ENOUGH_QUESTIONS");
  }
  const unseen = shuffleCrypto(unseenIds.filter((id) => poolIds.includes(id)).slice());
  const seen = shuffleCrypto(poolIds.filter((id) => !unseenIds.includes(id)).slice());
  const picked = unseen.slice(0, count);
  if (picked.length < count) {
    picked.push(...seen.slice(0, count - picked.length));
  }
  return shuffleCrypto(picked);
}

/**
 * Questions for an in-progress attempt — no isCorrect exposed.
 * Serves the attempt snapshot when present; falls back to fixed examinationQuestions
 * for attempts started before snapshot support.
 */
export async function getExamQuestionsForAttempt(attemptId: string) {
  const snapshot = await db
    .select()
    .from(examinationAttemptQuestions)
    .where(eq(examinationAttemptQuestions.attemptId, attemptId))
    .orderBy(asc(examinationAttemptQuestions.position));

  if (snapshot.length > 0) {
    const qIds = snapshot.map((s) => s.questionId);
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
      .where(inArray(questionOptions.questionId, qIds));

    return snapshot.map((snap) => {
      const q = qRows.find((x) => x.id === snap.questionId)!;
      let orderIds: string[] = [];
      try {
        orderIds = JSON.parse(snap.optionOrder) as string[];
      } catch {
        orderIds = [];
      }
      const opts = options.filter((o) => o.questionId === q.id);
      const ordered =
        orderIds.length > 0
          ? orderIds
              .map((id, idx) => {
                const o = opts.find((x) => x.id === id);
                return o ? { id: o.id, optionText: o.optionText, order: idx } : null;
              })
              .filter(Boolean) as { id: string; optionText: string; order: number }[]
          : opts
              .slice()
              .sort((a, b) => a.order - b.order)
              .map((o, idx) => ({ id: o.id, optionText: o.optionText, order: idx }));
      return {
        id: q.id,
        questionText: q.questionText,
        difficulty: q.difficulty,
        order: snap.position,
        options: ordered,
      };
    });
  }

  // Legacy fallback: fixed list by examination id
  const [attempt] = await db
    .select()
    .from(examinationAttempts)
    .where(eq(examinationAttempts.id, attemptId))
    .limit(1);
  if (!attempt) return [];

  const links = await db
    .select({
      questionId: examinationQuestions.questionId,
      order: examinationQuestions.order,
    })
    .from(examinationQuestions)
    .where(eq(examinationQuestions.examinationId, attempt.examinationId))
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

  // Build the question snapshot for this attempt
  let snapshot: { questionId: string; position: number; optionOrder: string }[] = [];

  if (exam.drawFromPool) {
    if (!exam.courseId) throw new Error("NOT_ENOUGH_QUESTIONS");
    const pool = await db
      .select({ id: questions.id })
      .from(questions)
      .where(
        and(
          eq(questions.courseId, exam.courseId),
          eq(questions.status, "PUBLISHED"),
          or(eq(questions.usage, "EXAM"), eq(questions.usage, "BOTH"))
        )
      );
    const poolIds = pool.map((r) => r.id);

    // Prefer questions this student has not seen in prior attempts of this exam
    const prior = await db
      .select({ questionId: examinationAttemptQuestions.questionId })
      .from(examinationAttemptQuestions)
      .innerJoin(
        examinationAttempts,
        eq(examinationAttemptQuestions.attemptId, examinationAttempts.id)
      )
      .where(
        and(
          eq(examinationAttempts.userId, params.userId),
          eq(examinationAttempts.examinationId, params.examId)
        )
      );
    const seen = new Set(prior.map((r) => r.questionId));
    const unseen = poolIds.filter((id) => !seen.has(id));
    const drawn = drawExamQuestionIds(poolIds, unseen, exam.totalQuestions);

    const opts = await db
      .select({
        id: questionOptions.id,
        questionId: questionOptions.questionId,
      })
      .from(questionOptions)
      .where(inArray(questionOptions.questionId, drawn));

    snapshot = drawn.map((qId, pos) => {
      const oids = opts.filter((o) => o.questionId === qId).map((o) => o.id);
      shuffleCrypto(oids);
      return {
        questionId: qId,
        position: pos + 1,
        optionOrder: JSON.stringify(oids),
      };
    });
  } else {
    const links = await db
      .select({
        questionId: examinationQuestions.questionId,
        order: examinationQuestions.order,
      })
      .from(examinationQuestions)
      .where(eq(examinationQuestions.examinationId, params.examId))
      .orderBy(asc(examinationQuestions.order));

    const qIds = links.map((l) => l.questionId);
    const opts =
      qIds.length > 0
        ? await db
            .select({
              id: questionOptions.id,
              questionId: questionOptions.questionId,
            })
            .from(questionOptions)
            .where(inArray(questionOptions.questionId, qIds))
        : [];

    snapshot = links.map((link) => {
      const oids = opts.filter((o) => o.questionId === link.questionId).map((o) => o.id);
      return {
        questionId: link.questionId,
        position: link.order,
        optionOrder: JSON.stringify(oids),
      };
    });
  }

  const attemptId = createId("examatt");
  const [attempt] = await db.transaction(async (tx) => {
    const [row] = await tx
      .insert(examinationAttempts)
      .values({
        id: attemptId,
        examinationId: params.examId,
        userId: params.userId,
        status: "IN_PROGRESS",
        startedAt: now,
        deadlineAt,
        totalQuestions: snapshot.length || exam.totalQuestions,
      })
      .returning();

    if (snapshot.length > 0) {
      await tx.insert(examinationAttemptQuestions).values(
        snapshot.map((s) => ({
          id: createId("eaq"),
          attemptId,
          questionId: s.questionId,
          position: s.position,
          optionOrder: s.optionOrder,
        }))
      );
    }
    return [row];
  });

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

  // Prefer attempt snapshot; fall back to fixed examination_questions
  const snapRows = await db
    .select({ questionId: examinationAttemptQuestions.questionId })
    .from(examinationAttemptQuestions)
    .where(eq(examinationAttemptQuestions.attemptId, params.attemptId))
    .orderBy(asc(examinationAttemptQuestions.position));

  let qIds = snapRows.map((r) => r.questionId);
  if (qIds.length === 0) {
    const links = await db
      .select({ questionId: examinationQuestions.questionId })
      .from(examinationQuestions)
      .where(eq(examinationQuestions.examinationId, attempt.examinationId));
    qIds = links.map((l) => l.questionId);
  }

  const optionRows =
    qIds.length > 0
      ? await db
          .select({
            questionId: questionOptions.questionId,
            optionId: questionOptions.id,
            isCorrect: questionOptions.isCorrect,
          })
          .from(questionOptions)
          .where(inArray(questionOptions.questionId, qIds))
      : [];

  const correctMap = new Map<string, string>();
  const validByQ = new Map<string, Set<string>>();
  for (const r of optionRows) {
    let set = validByQ.get(r.questionId);
    if (!set) {
      set = new Set();
      validByQ.set(r.questionId, set);
    }
    set.add(r.optionId);
    if (r.isCorrect) correctMap.set(r.questionId, r.optionId);
  }

  let correctCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;

  const graded: {
    questionId: string;
    selectedOptionId: string | null;
    isCorrect: boolean | null;
  }[] = [];

  for (const qId of qIds) {
    const raw = params.answers[qId] ?? null;
    const valid = validByQ.get(qId);
    const selected = raw && valid?.has(raw) ? raw : null;
    const correctOpt = correctMap.get(qId) ?? null;
    if (!raw) {
      unansweredCount++;
      graded.push({ questionId: qId, selectedOptionId: null, isCorrect: null });
    } else if (selected && correctOpt && selected === correctOpt) {
      correctCount++;
      graded.push({ questionId: qId, selectedOptionId: selected, isCorrect: true });
    } else {
      incorrectCount++;
      graded.push({ questionId: qId, selectedOptionId: selected, isCorrect: false });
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
