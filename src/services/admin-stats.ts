import { eq, count } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  users,
  faculties,
  departments,
  courses,
  topics,
  questions,
  activationCodes,
  subscriptions,
  examinations,
  academicSessions,
  semesters,
} from "@/database/schema";

export async function getAdminOverviewStats() {
  const [
    studentCount,
    activeSubscriptionCount,
    inactiveSubscriptionCount,
    facultyCount,
    departmentCount,
    courseCount,
    publishedTopicCount,
    questionCount,
    codesGenerated,
    codesRedeemed,
    examCount,
    sessionCount,
  ] = await Promise.all([
    db.select({ value: count() }).from(users).where(eq(users.role, "STUDENT")).then((r) => r[0]?.value ?? 0),
    db.select({ value: count() }).from(subscriptions).where(eq(subscriptions.status, "ACTIVE")).then((r) => r[0]?.value ?? 0),
    db.select({ value: count() }).from(subscriptions).where(eq(subscriptions.status, "INACTIVE")).then((r) => r[0]?.value ?? 0),
    db.select({ value: count() }).from(faculties).where(eq(faculties.isActive, true)).then((r) => r[0]?.value ?? 0),
    db.select({ value: count() }).from(departments).where(eq(departments.isActive, true)).then((r) => r[0]?.value ?? 0),
    db.select({ value: count() }).from(courses).where(eq(courses.isActive, true)).then((r) => r[0]?.value ?? 0),
    db.select({ value: count() }).from(topics).where(eq(topics.status, "PUBLISHED")).then((r) => r[0]?.value ?? 0),
    db.select({ value: count() }).from(questions).where(eq(questions.status, "PUBLISHED")).then((r) => r[0]?.value ?? 0),
    db.select({ value: count() }).from(activationCodes).then((r) => r[0]?.value ?? 0),
    db.select({ value: count() }).from(activationCodes).where(eq(activationCodes.status, "REDEEMED")).then((r) => r[0]?.value ?? 0),
    db.select({ value: count() }).from(examinations).then((r) => r[0]?.value ?? 0),
    db.select({ value: count() }).from(academicSessions).then((r) => r[0]?.value ?? 0),
  ]);

  const studentsByFaculty = await db
    .select({
      facultyId: users.facultyId,
      facultyName: faculties.name,
      count: count(),
    })
    .from(users)
    .leftJoin(faculties, eq(users.facultyId, faculties.id))
    .where(eq(users.role, "STUDENT"))
    .groupBy(users.facultyId, faculties.name);

  return {
    students: studentCount,
    activeSubscriptions: activeSubscriptionCount,
    inactiveSubscriptions: inactiveSubscriptionCount,
    faculties: facultyCount,
    departments: departmentCount,
    courses: courseCount,
    publishedTopics: publishedTopicCount,
    questions: questionCount,
    codesGenerated,
    codesRedeemed,
    examinations: examCount,
    sessions: sessionCount,
    studentsByFaculty,
  };
}

export async function getActiveSemester() {
  const rows = await db
    .select({
      id: semesters.id,
      name: semesters.name,
      code: semesters.code,
      priceNaira: semesters.priceNaira,
      isActive: semesters.isActive,
      sessionId: semesters.sessionId,
      sessionName: academicSessions.name,
    })
    .from(semesters)
    .leftJoin(academicSessions, eq(semesters.sessionId, academicSessions.id))
    .where(eq(semesters.isActive, true))
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  return {
    ...row,
    session: row.sessionName ? { name: row.sessionName } : null,
  };
}
