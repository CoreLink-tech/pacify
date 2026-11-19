import { and, count, desc, eq, gte, inArray, isNotNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  users,
  faculties,
  subscriptions,
  activationCodes,
  semesters,
  questionAttempts,
  examinationAttempts,
  courses,
  topics,
  questions,
} from "@/database/schema";

const DAY_MS = 86_400_000;

const daysAgo = (n: number) => new Date(Date.now() - n * DAY_MS);
const toSec = (d: Date) => Math.floor(d.getTime() / 1000);
const num = (v: unknown) => Number(v ?? 0) || 0;

/** ISO dates (UTC) for the last n days, oldest first. */
function lastNDays(n: number): string[] {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  return Array.from({ length: n }, (_, i) =>
    new Date(today.getTime() - (n - 1 - i) * DAY_MS).toISOString().slice(0, 10)
  );
}

/** ISO dates (UTC) of the Mondays of the last n weeks, oldest first. */
function lastNWeeks(n: number): string[] {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return Array.from({ length: n }, (_, i) =>
    new Date(d.getTime() - (n - 1 - i) * 7 * DAY_MS).toISOString().slice(0, 10)
  );
}

export type CeoDashboard = Awaited<ReturnType<typeof getCeoDashboard>>;

/**
 * Executive metrics for the CEO dashboard.
 *
 * Revenue is ESTIMATED from redeemed activation codes at the price of the
 * semester each code belongs to. It is not read from a payment provider, so it
 * counts codes that were redeemed, not money received.
 *
 * All queries run in one parallel batch.
 */
export async function getCeoDashboard() {
  const d7 = toSec(daysAgo(7));
  const d30 = toSec(daysAgo(30));

  const signupDay = sql<string>`strftime('%Y-%m-%d', ${users.createdAt}, 'unixepoch')`;
  const revenueWeek = sql<string>`strftime('%Y-%m-%d', ${activationCodes.redeemedAt}, 'unixepoch', 'weekday 0', '-6 days')`;
  const priceSum = sql<number>`coalesce(sum(${semesters.priceNaira}), 0)`;

  const [
    studentTotals,
    subTotals,
    revenueTotals,
    codeInventory,
    signupRows,
    weeklyRevenueRows,
    revenueBySemester,
    practice,
    exams,
    activeLearnersRows,
    practiceUsers,
    examUsers,
    byFaculty,
    contentHealth,
    recentActivations,
  ] = await Promise.all([
    db
      .select({
        students: count(),
        onboarded: sql<number>`coalesce(sum(case when ${users.onboardingCompleted} = 1 then 1 else 0 end), 0)`,
        new7: sql<number>`coalesce(sum(case when ${users.createdAt} >= ${d7} then 1 else 0 end), 0)`,
        new30: sql<number>`coalesce(sum(case when ${users.createdAt} >= ${d30} then 1 else 0 end), 0)`,
      })
      .from(users)
      .where(eq(users.role, "STUDENT")),

    db
      .select({
        active: sql<number>`count(distinct case when ${subscriptions.status} = 'ACTIVE' then ${subscriptions.userId} end)`,
        everPaid: sql<number>`count(distinct case when ${subscriptions.status} in ('ACTIVE', 'EXPIRED') then ${subscriptions.userId} end)`,
      })
      .from(subscriptions),

    db
      .select({
        total: priceSum,
        last7: sql<number>`coalesce(sum(case when ${activationCodes.redeemedAt} >= ${d7} then ${semesters.priceNaira} else 0 end), 0)`,
        last30: sql<number>`coalesce(sum(case when ${activationCodes.redeemedAt} >= ${d30} then ${semesters.priceNaira} else 0 end), 0)`,
        redeemed: count(),
      })
      .from(activationCodes)
      .innerJoin(semesters, eq(activationCodes.semesterId, semesters.id))
      .where(eq(activationCodes.status, "REDEEMED")),

    db
      .select({ status: activationCodes.status, n: count() })
      .from(activationCodes)
      .groupBy(activationCodes.status),

    db
      .select({ day: signupDay, n: count() })
      .from(users)
      .where(and(eq(users.role, "STUDENT"), gte(users.createdAt, daysAgo(30))))
      .groupBy(signupDay),

    db
      .select({ week: revenueWeek, revenue: priceSum, n: count() })
      .from(activationCodes)
      .innerJoin(semesters, eq(activationCodes.semesterId, semesters.id))
      .where(
        and(
          eq(activationCodes.status, "REDEEMED"),
          gte(activationCodes.redeemedAt, daysAgo(56))
        )
      )
      .groupBy(revenueWeek),

    db
      .select({
        semester: semesters.name,
        isActive: semesters.isActive,
        price: semesters.priceNaira,
        redeemed: count(),
        revenue: priceSum,
      })
      .from(activationCodes)
      .innerJoin(semesters, eq(activationCodes.semesterId, semesters.id))
      .where(eq(activationCodes.status, "REDEEMED"))
      .groupBy(semesters.id, semesters.name, semesters.isActive, semesters.priceNaira),

    db
      .select({
        n7: sql<number>`coalesce(sum(case when ${questionAttempts.createdAt} >= ${d7} then 1 else 0 end), 0)`,
        n30: sql<number>`coalesce(sum(case when ${questionAttempts.createdAt} >= ${d30} then 1 else 0 end), 0)`,
        avg30: sql<number>`coalesce(avg(case when ${questionAttempts.createdAt} >= ${d30} then ${questionAttempts.percentage} end), 0)`,
      })
      .from(questionAttempts)
      .where(isNotNull(questionAttempts.submittedAt)),

    db
      .select({
        n7: sql<number>`coalesce(sum(case when ${examinationAttempts.createdAt} >= ${d7} then 1 else 0 end), 0)`,
        n30: sql<number>`coalesce(sum(case when ${examinationAttempts.createdAt} >= ${d30} then 1 else 0 end), 0)`,
        avg30: sql<number>`coalesce(avg(case when ${examinationAttempts.createdAt} >= ${d30} then ${examinationAttempts.percentage} end), 0)`,
      })
      .from(examinationAttempts)
      .where(inArray(examinationAttempts.status, ["SUBMITTED", "AUTO_SUBMITTED"])),

    db.all(
      sql`SELECT COUNT(*) AS n FROM (
        SELECT user_id FROM question_attempts WHERE created_at >= ${d7}
        UNION SELECT user_id FROM examination_attempts WHERE created_at >= ${d7}
        UNION SELECT user_id FROM topic_progress WHERE last_accessed_at >= ${d7}
      )`
    ) as Promise<{ n: number }[]>,

    db
      .select({ n: sql<number>`count(distinct ${questionAttempts.userId})` })
      .from(questionAttempts),

    db
      .select({ n: sql<number>`count(distinct ${examinationAttempts.userId})` })
      .from(examinationAttempts),

    db
      .select({
        faculty: faculties.name,
        students: sql<number>`count(distinct ${users.id})`,
        subscribed: sql<number>`count(distinct case when ${subscriptions.status} = 'ACTIVE' then ${users.id} end)`,
      })
      .from(users)
      .leftJoin(faculties, eq(users.facultyId, faculties.id))
      .leftJoin(subscriptions, eq(subscriptions.userId, users.id))
      .where(eq(users.role, "STUDENT"))
      .groupBy(faculties.name),

    db
      .select({
        code: courses.code,
        title: courses.title,
        topics: sql<number>`(select count(*) from ${topics} where ${topics.courseId} = ${courses.id} and ${topics.status} = 'PUBLISHED')`,
        questions: sql<number>`(select count(*) from ${questions} where ${questions.courseId} = ${courses.id} and ${questions.status} = 'PUBLISHED')`,
      })
      .from(courses)
      .where(eq(courses.isActive, true))
      .orderBy(courses.code),

    db
      .select({
        at: activationCodes.redeemedAt,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        semester: semesters.name,
        price: semesters.priceNaira,
      })
      .from(activationCodes)
      .innerJoin(semesters, eq(activationCodes.semesterId, semesters.id))
      .leftJoin(users, eq(activationCodes.redeemedBy, users.id))
      .where(eq(activationCodes.status, "REDEEMED"))
      .orderBy(desc(activationCodes.redeemedAt))
      .limit(8),
  ]);

  const students = num(studentTotals[0]?.students);
  const activeSubscribers = num(subTotals[0]?.active);
  const everPaid = num(subTotals[0]?.everPaid);

  // Fill gaps so charts show zero days / weeks instead of skipping them.
  const signupMap = new Map(signupRows.map((r) => [r.day, num(r.n)]));
  const signupsByDay = lastNDays(30).map((day) => ({
    label: day,
    value: signupMap.get(day) ?? 0,
  }));

  const weekMap = new Map(weeklyRevenueRows.map((r) => [r.week, num(r.revenue)]));
  const revenueByWeek = lastNWeeks(8).map((week) => ({
    label: week,
    value: weekMap.get(week) ?? 0,
  }));

  const codes = Object.fromEntries(
    codeInventory.map((r) => [r.status, num(r.n)])
  ) as Record<string, number>;

  const practicedStudents = num(practiceUsers[0]?.n);
  const examStudents = num(examUsers[0]?.n);

  return {
    generatedAt: new Date(),
    kpis: {
      students,
      newStudents7: num(studentTotals[0]?.new7),
      newStudents30: num(studentTotals[0]?.new30),
      activeSubscribers,
      conversionRate: students > 0 ? (everPaid / students) * 100 : 0,
      revenueTotal: num(revenueTotals[0]?.total),
      revenue30: num(revenueTotals[0]?.last30),
      revenue7: num(revenueTotals[0]?.last7),
      codesRedeemed: num(revenueTotals[0]?.redeemed),
      activeLearners7: num(activeLearnersRows[0]?.n),
    },
    funnel: [
      { label: "Signed up", value: students },
      { label: "Finished onboarding", value: num(studentTotals[0]?.onboarded) },
      { label: "Paid (activated)", value: everPaid },
      { label: "Practised questions", value: practicedStudents },
      { label: "Took a mock exam", value: examStudents },
    ],
    codes: {
      available: codes.AVAILABLE ?? 0,
      redeemed: codes.REDEEMED ?? 0,
      revoked: codes.REVOKED ?? 0,
      expired: codes.EXPIRED ?? 0,
    },
    signupsByDay,
    revenueByWeek,
    revenueBySemester: revenueBySemester.map((r) => ({
      semester: r.semester,
      isActive: r.isActive,
      price: num(r.price),
      redeemed: num(r.redeemed),
      revenue: num(r.revenue),
    })),
    engagement: {
      practice7: num(practice[0]?.n7),
      practice30: num(practice[0]?.n30),
      practiceAvg: num(practice[0]?.avg30),
      exams7: num(exams[0]?.n7),
      exams30: num(exams[0]?.n30),
      examsAvg: num(exams[0]?.avg30),
    },
    byFaculty: byFaculty
      .map((r) => ({
        faculty: r.faculty ?? "Not set",
        students: num(r.students),
        subscribed: num(r.subscribed),
      }))
      .sort((a, b) => b.students - a.students),
    contentHealth: contentHealth.map((r) => ({
      code: r.code,
      title: r.title,
      topics: num(r.topics),
      questions: num(r.questions),
    })),
    recentActivations: recentActivations.map((r) => ({
      at: r.at,
      who:
        [r.firstName, r.lastName].filter(Boolean).join(" ") ||
        r.email ||
        "Unknown",
      semester: r.semester,
      price: num(r.price),
    })),
  };
}
