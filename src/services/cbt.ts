import { eq, and, asc, inArray, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  questions,
  questionOptions,
  questionAttempts,
  questionAttemptAnswers,
  topics,
  courses,
} from "@/database/schema";
import { createId } from "@/lib/utils/id";

/** Options whose wording should stay last after a shuffle. */
function isPinnedLastOption(text: string): boolean {
  const t = text.trim().toLowerCase();
  return (
    t.startsWith("all of the above") ||
    t.startsWith("none of the above") ||
    t.startsWith("both ") ||
    t === "both a and b" ||
    t === "both a and c" ||
    t === "a and b only" ||
    t === "a, b and c"
  );
}

/** Fisher–Yates shuffle (in place). */
function shuffleInPlace<T>(arr: T[]): void {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i]!;
    arr[i] = arr[j]!;
    arr[j] = tmp;
  }
}

/**
 * Questions for practice — never includes isCorrect for the client before submit.
 * The ID set is deterministic (orderBy createdAt + limit). Display order of
 * questions and of options is shuffled per call so sessions feel different;
 * grading and mobile re-derivation use IDs only, so the set stays identical.
 * "All of the above" / "None of the above" / "Both …" options stay last.
 */
export async function getPracticeQuestions(topicId: string, limit = 20) {
  const rows = await db
    .select({
      id: questions.id,
      questionText: questions.questionText,
      difficulty: questions.difficulty,
      source: questions.source,
    })
    .from(questions)
    .where(
      and(
        eq(questions.topicId, topicId),
        eq(questions.status, "PUBLISHED"),
        // Topic quizzes must never include exam-pool-only questions
        inArray(questions.usage, ["PRACTICE", "BOTH"])
      )
    )
    .orderBy(asc(questions.createdAt))
    .limit(limit);

  if (rows.length === 0) return [];

  // Shuffle question display order after the limit is applied so the graded
  // ID set is unchanged.
  shuffleInPlace(rows);

  const qIds = rows.map((q) => q.id);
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

  return rows.map((q) => {
    const opts = options
      .filter((o) => o.questionId === q.id)
      .map((o) => ({ id: o.id, optionText: o.optionText, order: o.order }));

    const pinned = opts.filter((o) => isPinnedLastOption(o.optionText));
    const rest = opts.filter((o) => !isPinnedLastOption(o.optionText));
    shuffleInPlace(rest);
    const ordered = rest.concat(pinned);
    // Re-number order so Android (sortedBy { order }) and the web array
    // both show the shuffled sequence.
    ordered.forEach((o, i) => {
      o.order = i;
    });

    return { ...q, options: ordered };
  });
}

export async function getTopicMeta(topicId: string) {
  const [row] = await db
    .select({
      id: topics.id,
      title: topics.title,
      courseId: topics.courseId,
      courseCode: courses.code,
      courseTitle: courses.title,
    })
    .from(topics)
    .innerJoin(courses, eq(topics.courseId, courses.id))
    .where(eq(topics.id, topicId))
    .limit(1);
  return row ?? null;
}

type AnswerMap = Record<string, string>; // questionId -> optionId

/**
 * Server-side scoring. Correct answers never leave the server until after submit.
 */
export async function submitPracticeAttempt(params: {
  userId: string;
  topicId: string;
  courseId: string | null;
  answers: AnswerMap;
  questionIds: string[];
  timeSpentSeconds: number;
}) {
  const { userId, topicId, courseId, answers, questionIds, timeSpentSeconds } =
    params;

  if (questionIds.length === 0) {
    throw new Error("No questions in attempt");
  }

  // Load all options for these questions (membership + correctness).
  // Invalid selectedOptionIds must not be written (FK to question_options)
  // and are treated as incorrect instead of 500-ing.
  const optionRows = await db
    .select({
      questionId: questionOptions.questionId,
      optionId: questionOptions.id,
      isCorrect: questionOptions.isCorrect,
      explanation: questions.explanation,
    })
    .from(questionOptions)
    .innerJoin(questions, eq(questionOptions.questionId, questions.id))
    .where(inArray(questionOptions.questionId, questionIds));

  const correctByQuestion = new Map<string, string>();
  const validOptionsByQuestion = new Map<string, Set<string>>();
  for (const r of optionRows) {
    let set = validOptionsByQuestion.get(r.questionId);
    if (!set) {
      set = new Set();
      validOptionsByQuestion.set(r.questionId, set);
    }
    set.add(r.optionId);
    if (r.isCorrect) {
      correctByQuestion.set(r.questionId, r.optionId);
    }
  }

  let correctCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;

  const graded: {
    questionId: string;
    selectedOptionId: string | null;
    isCorrect: boolean | null;
  }[] = [];

  for (const qId of questionIds) {
    const rawSelected = answers[qId] ?? null;
    const valid = validOptionsByQuestion.get(qId);
    // Drop option ids that do not belong to this question (avoids FK failure).
    const selected =
      rawSelected && valid?.has(rawSelected) ? rawSelected : null;
    const correctOpt = correctByQuestion.get(qId) ?? null;

    if (!rawSelected) {
      unansweredCount++;
      graded.push({
        questionId: qId,
        selectedOptionId: null,
        isCorrect: null,
      });
    } else if (selected && correctOpt && selected === correctOpt) {
      correctCount++;
      graded.push({
        questionId: qId,
        selectedOptionId: selected,
        isCorrect: true,
      });
    } else {
      // Wrong answer, or a forged option id that was stripped → incorrect.
      incorrectCount++;
      graded.push({
        questionId: qId,
        selectedOptionId: selected,
        isCorrect: false,
      });
    }
  }

  const total = questionIds.length;
  const scorePercentage =
    total > 0 ? Math.round((correctCount / total) * 1000) / 10 : 0;

  const attemptId = createId("att");

  await db.insert(questionAttempts).values({
    id: attemptId,
    userId,
    courseId: courseId ?? null,
    topicId,
    totalQuestions: total,
    correctCount,
    incorrectCount,
    unansweredCount,
    percentage: scorePercentage,
    score: correctCount,
    timeSpentSeconds,
    startedAt: new Date(Date.now() - timeSpentSeconds * 1000),
    submittedAt: new Date(),
  });

  if (graded.length > 0) {
    await db.insert(questionAttemptAnswers).values(
      graded.map((g) => ({
        id: createId("ans"),
        attemptId,
        questionId: g.questionId,
        selectedOptionId: g.selectedOptionId,
        isCorrect: g.isCorrect,
        answeredAt: g.selectedOptionId ? new Date() : null,
      }))
    );
  }

  // Build result detail (now safe to include correctness + explanations)
  const questionRows = await db
    .select({
      id: questions.id,
      questionText: questions.questionText,
      explanation: questions.explanation,
    })
    .from(questions)
    .where(inArray(questions.id, questionIds));

  const allOptions = await db
    .select({
      id: questionOptions.id,
      questionId: questionOptions.questionId,
      optionText: questionOptions.optionText,
      isCorrect: questionOptions.isCorrect,
      order: questionOptions.order,
    })
    .from(questionOptions)
    .where(inArray(questionOptions.questionId, questionIds))
    .orderBy(asc(questionOptions.order));

  const details = questionRows.map((q) => {
    const g = graded.find((x) => x.questionId === q.id);
    return {
      questionId: q.id,
      questionText: q.questionText,
      explanation: q.explanation,
      selectedOptionId: g?.selectedOptionId ?? null,
      isCorrect: g?.isCorrect ?? null,
      options: allOptions
        .filter((o) => o.questionId === q.id)
        .map((o) => ({
          id: o.id,
          optionText: o.optionText,
          isCorrect: o.isCorrect,
        })),
    };
  });

  return {
    attemptId,
    totalQuestions: total,
    correctCount,
    incorrectCount,
    unansweredCount,
    percentage: scorePercentage,
    timeSpentSeconds,
    details,
  };
}

export async function getAttemptResult(attemptId: string, userId: string) {
  const [attempt] = await db
    .select()
    .from(questionAttempts)
    .where(
      and(
        eq(questionAttempts.id, attemptId),
        eq(questionAttempts.userId, userId)
      )
    )
    .limit(1);

  if (!attempt) return null;

  const answers = await db
    .select()
    .from(questionAttemptAnswers)
    .where(eq(questionAttemptAnswers.attemptId, attemptId));

  const qIds = answers.map((a) => a.questionId);
  if (qIds.length === 0) {
    return { attempt, details: [] as const };
  }

  const questionRows = await db
    .select({
      id: questions.id,
      questionText: questions.questionText,
      explanation: questions.explanation,
    })
    .from(questions)
    .where(inArray(questions.id, qIds));

  const allOptions = await db
    .select({
      id: questionOptions.id,
      questionId: questionOptions.questionId,
      optionText: questionOptions.optionText,
      isCorrect: questionOptions.isCorrect,
    })
    .from(questionOptions)
    .where(inArray(questionOptions.questionId, qIds));

  const details = questionRows.map((q) => {
    const a = answers.find((x) => x.questionId === q.id);
    return {
      questionId: q.id,
      questionText: q.questionText,
      explanation: q.explanation,
      selectedOptionId: a?.selectedOptionId ?? null,
      isCorrect: a?.isCorrect ?? null,
      options: allOptions
        .filter((o) => o.questionId === q.id)
        .map((o) => ({
          id: o.id,
          optionText: o.optionText,
          isCorrect: o.isCorrect,
        })),
    };
  });

  return { attempt, details };
}

export async function getUserTopicAttempts(userId: string, topicId: string) {
  return db
    .select({
      id: questionAttempts.id,
      scorePercentage: questionAttempts.percentage,
      correctCount: questionAttempts.correctCount,
      totalQuestions: questionAttempts.totalQuestions,
      submittedAt: questionAttempts.submittedAt,
      timeSpentSeconds: questionAttempts.timeSpentSeconds,
    })
    .from(questionAttempts)
    .where(
      and(
        eq(questionAttempts.userId, userId),
        eq(questionAttempts.topicId, topicId)
      )
    )
    .orderBy(sql`${questionAttempts.submittedAt} desc`)
    .limit(10);
}

/**
 * Instant feedback for a single practice answer. Never works for EXAM-only
 * questions (would leak the exam pool). No DB writes.
 */
export async function checkPracticeAnswer(params: {
  topicId: string;
  questionId: string;
  optionId: string;
}): Promise<
  | { ok: true; isCorrect: boolean; correctOptionId: string; explanation: string | null }
  | { ok: false; error: string }
> {
  const [q] = await db
    .select({
      id: questions.id,
      topicId: questions.topicId,
      status: questions.status,
      usage: questions.usage,
      explanation: questions.explanation,
    })
    .from(questions)
    .where(eq(questions.id, params.questionId))
    .limit(1);

  if (!q || q.topicId !== params.topicId || q.status !== "PUBLISHED") {
    return { ok: false, error: "Question not found for this topic." };
  }
  if (q.usage !== "PRACTICE" && q.usage !== "BOTH") {
    return { ok: false, error: "This question is not available for practice feedback." };
  }

  const opts = await db
    .select({
      id: questionOptions.id,
      isCorrect: questionOptions.isCorrect,
    })
    .from(questionOptions)
    .where(eq(questionOptions.questionId, params.questionId));

  if (!opts.some((o) => o.id === params.optionId)) {
    return { ok: false, error: "Option does not belong to this question." };
  }

  const correct = opts.find((o) => o.isCorrect);
  if (!correct) {
    return { ok: false, error: "Question has no correct option configured." };
  }

  return {
    ok: true,
    isCorrect: params.optionId === correct.id,
    correctOptionId: correct.id,
    explanation: q.explanation ?? null,
  };
}
