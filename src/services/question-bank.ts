import { count, desc, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { questions, courses, topics, examinations } from "@/database/schema";

const num = (v: unknown) => Number(v ?? 0) || 0;

/** Read-only overview of the question bank, fetched in one parallel batch. */
export async function getQuestionBankOverview() {
  const [byStatus, bySource, perCourse, recent, exams] = await Promise.all([
    db
      .select({ status: questions.status, n: count() })
      .from(questions)
      .groupBy(questions.status),

    db
      .select({ source: questions.source, n: count() })
      .from(questions)
      .groupBy(questions.source),

    db
      .select({
        code: courses.code,
        title: courses.title,
        courseId: courses.id,
        total: sql<number>`count(${questions.id})`,
        published: sql<number>`coalesce(sum(case when ${questions.status} = 'PUBLISHED' then 1 else 0 end), 0)`,
        practice: sql<number>`coalesce(sum(case when ${questions.status} = 'PUBLISHED' and ${questions.usage} in ('PRACTICE','BOTH') then 1 else 0 end), 0)`,
        examPool: sql<number>`coalesce(sum(case when ${questions.status} = 'PUBLISHED' and ${questions.usage} in ('EXAM','BOTH') then 1 else 0 end), 0)`,
      })
      .from(courses)
      .leftJoin(questions, eq(questions.courseId, courses.id))
      .where(eq(courses.isActive, true))
      .groupBy(courses.id, courses.code, courses.title)
      .orderBy(courses.code),

    db
      .select({
        id: questions.id,
        text: questions.questionText,
        status: questions.status,
        difficulty: questions.difficulty,
        source: questions.source,
        courseCode: courses.code,
        topicTitle: topics.title,
        createdAt: questions.createdAt,
      })
      .from(questions)
      .leftJoin(courses, eq(questions.courseId, courses.id))
      .leftJoin(topics, eq(questions.topicId, topics.id))
      .orderBy(desc(questions.createdAt))
      .limit(50),

    db
      .select({
        courseId: examinations.courseId,
        totalQuestions: examinations.totalQuestions,
        drawFromPool: examinations.drawFromPool,
      })
      .from(examinations)
      .where(eq(examinations.status, "PUBLISHED")),
  ]);

  const status = Object.fromEntries(byStatus.map((r) => [r.status, num(r.n)])) as Record<string, number>;
  const source = Object.fromEntries(bySource.map((r) => [r.source, num(r.n)])) as Record<string, number>;

  const examByCourse = new Map<string, { totalQuestions: number; drawFromPool: boolean }>();
  for (const e of exams) {
    if (e.courseId) examByCourse.set(e.courseId, {
      totalQuestions: e.totalQuestions,
      drawFromPool: !!e.drawFromPool,
    });
  }

  return {
    status,
    source,
    total: Object.values(status).reduce((a, b) => a + b, 0),
    perCourse: perCourse.map((r) => {
      const exam = examByCourse.get(r.courseId);
      const practice = num(r.practice);
      const examPool = num(r.examPool);
      const need = exam?.drawFromPool ? Math.max(150, (exam.totalQuestions || 0) * 3) : 150;
      const poolWarning = examPool < need;
      return {
        code: r.code,
        title: r.title,
        total: num(r.total),
        published: num(r.published),
        practice,
        examPool,
        poolWarning,
        poolNeed: need,
      };
    }),
    recent,
  };
}
