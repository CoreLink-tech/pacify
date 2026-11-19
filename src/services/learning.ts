import { eq, and, asc, desc, sql, count } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  courses,
  topics,
  topicProgress,
  learningMaterials,
  faculties,
  departments,
  academicLevels,
  users,
} from "@/database/schema";

/**
 * Courses visible to a student based on their faculty / department / level.
 * Only active courses are returned.
 */
export async function getStudentCourses(params: {
  facultyId: string | null;
  departmentId: string | null;
  levelId: string | null;
}) {
  const conditions = [eq(courses.isActive, true)];

  // Prefer department match; fall back to faculty + level
  if (params.departmentId) {
    conditions.push(eq(courses.departmentId, params.departmentId));
  } else if (params.facultyId) {
    conditions.push(eq(courses.facultyId, params.facultyId));
  }
  if (params.levelId) {
    conditions.push(eq(courses.levelId, params.levelId));
  }

  return db
    .select({
      id: courses.id,
      code: courses.code,
      title: courses.title,
      description: courses.description,
      creditUnits: courses.creditUnits,
      facultyName: faculties.name,
      departmentName: departments.name,
      levelName: academicLevels.name,
    })
    .from(courses)
    .leftJoin(faculties, eq(courses.facultyId, faculties.id))
    .leftJoin(departments, eq(courses.departmentId, departments.id))
    .leftJoin(academicLevels, eq(courses.levelId, academicLevels.id))
    .where(and(...conditions))
    .orderBy(asc(courses.code));
}

export async function getCourseWithTopics(courseId: string, userId: string) {
  const [course] = await db
    .select({
      id: courses.id,
      code: courses.code,
      title: courses.title,
      description: courses.description,
      creditUnits: courses.creditUnits,
      facultyName: faculties.name,
      departmentName: departments.name,
      levelName: academicLevels.name,
    })
    .from(courses)
    .leftJoin(faculties, eq(courses.facultyId, faculties.id))
    .leftJoin(departments, eq(courses.departmentId, departments.id))
    .leftJoin(academicLevels, eq(courses.levelId, academicLevels.id))
    .where(and(eq(courses.id, courseId), eq(courses.isActive, true)))
    .limit(1);

  if (!course) return null;

  const topicRows = await db
    .select({
      id: topics.id,
      title: topics.title,
      slug: topics.slug,
      order: topics.order,
      description: topics.description,
      status: topics.status,
      estimatedMinutes: topics.estimatedMinutes,
      isCompleted: topicProgress.isCompleted,
      lastAccessedAt: topicProgress.lastAccessedAt,
    })
    .from(topics)
    .leftJoin(
      topicProgress,
      and(
        eq(topicProgress.topicId, topics.id),
        eq(topicProgress.userId, userId)
      )
    )
    .where(and(eq(topics.courseId, courseId), eq(topics.status, "PUBLISHED")))
    .orderBy(asc(topics.order));

  const total = topicRows.length;
  const completed = topicRows.filter((t) => t.isCompleted).length;
  const progressPercent = total > 0 ? Math.round((completed / total) * 100) : 0;

  return {
    course,
    topics: topicRows,
    progress: { total, completed, percent: progressPercent },
  };
}

export async function getTopicForStudent(topicId: string, userId: string) {
  const [topic] = await db
    .select({
      id: topics.id,
      title: topics.title,
      slug: topics.slug,
      description: topics.description,
      order: topics.order,
      status: topics.status,
      estimatedMinutes: topics.estimatedMinutes,
      courseId: topics.courseId,
      courseCode: courses.code,
      courseTitle: courses.title,
    })
    .from(topics)
    .innerJoin(courses, eq(topics.courseId, courses.id))
    .where(and(eq(topics.id, topicId), eq(topics.status, "PUBLISHED")))
    .limit(1);

  if (!topic) return null;

  const materialsQ = db
    .select({
      id: learningMaterials.id,
      title: learningMaterials.title,
      content: learningMaterials.content,
      contentFormat: learningMaterials.contentFormat,
      version: learningMaterials.version,
    })
    .from(learningMaterials)
    .where(
      and(
        eq(learningMaterials.topicId, topicId),
        eq(learningMaterials.status, "PUBLISHED")
      )
    )
    .orderBy(desc(learningMaterials.version))
    .limit(1);

  const progressQ = db
    .select()
    .from(topicProgress)
    .where(
      and(eq(topicProgress.userId, userId), eq(topicProgress.topicId, topicId))
    )
    .limit(1);

  // Sibling topics for prev/next navigation
  const siblingsQ = db
    .select({
      id: topics.id,
      title: topics.title,
      order: topics.order,
    })
    .from(topics)
    .where(
      and(eq(topics.courseId, topic.courseId), eq(topics.status, "PUBLISHED"))
    )
    .orderBy(asc(topics.order));

  // These three only need the topic row above, so run them together
  // (one round trip instead of three in a row).
  const [materials, progressRows, siblings] = await Promise.all([
    materialsQ,
    progressQ,
    siblingsQ,
  ]);
  const progress = progressRows[0];

  const idx = siblings.findIndex((s) => s.id === topicId);
  const prev = idx > 0 ? siblings[idx - 1] : null;
  const next = idx >= 0 && idx < siblings.length - 1 ? siblings[idx + 1] : null;

  return {
    topic,
    material: materials[0] ?? null,
    progress: progress ?? null,
    prev,
    next,
  };
}

export async function recordTopicAccess(userId: string, topicId: string) {
  const existing = await db
    .select()
    .from(topicProgress)
    .where(
      and(eq(topicProgress.userId, userId), eq(topicProgress.topicId, topicId))
    )
    .limit(1);

  if (existing[0]) {
    await db
      .update(topicProgress)
      .set({ lastAccessedAt: new Date() })
      .where(eq(topicProgress.id, existing[0].id));
    return existing[0];
  }

  const { createId } = await import("@/lib/utils/id");
  const [topicRow] = await db
    .select({ courseId: topics.courseId })
    .from(topics)
    .where(eq(topics.id, topicId))
    .limit(1);
  if (!topicRow) return null;

  const [row] = await db
    .insert(topicProgress)
    .values({
      id: createId("prog"),
      userId,
      topicId,
      courseId: topicRow.courseId,
      isCompleted: false,
      lastAccessedAt: new Date(),
      openedAt: new Date(),
    })
    .returning();
  return row;
}

export async function markTopicComplete(userId: string, topicId: string) {
  const existing = await db
    .select()
    .from(topicProgress)
    .where(
      and(eq(topicProgress.userId, userId), eq(topicProgress.topicId, topicId))
    )
    .limit(1);

  if (existing[0]) {
    const [row] = await db
      .update(topicProgress)
      .set({
        isCompleted: true,
        completedAt: new Date(),
        lastAccessedAt: new Date(),
      })
      .where(eq(topicProgress.id, existing[0].id))
      .returning();
    return row;
  }

  const { createId } = await import("@/lib/utils/id");
  const [topicRow] = await db
    .select({ courseId: topics.courseId })
    .from(topics)
    .where(eq(topics.id, topicId))
    .limit(1);
  if (!topicRow) return null;

  const [row] = await db
    .insert(topicProgress)
    .values({
      id: createId("prog"),
      userId,
      topicId,
      courseId: topicRow.courseId,
      isCompleted: true,
      completedAt: new Date(),
      lastAccessedAt: new Date(),
      openedAt: new Date(),
    })
    .returning();
  return row;
}

export async function getRecentProgress(userId: string, limit = 5) {
  return db
    .select({
      topicId: topicProgress.topicId,
      isCompleted: topicProgress.isCompleted,
      lastAccessedAt: topicProgress.lastAccessedAt,
      topicTitle: topics.title,
      courseCode: courses.code,
      courseId: courses.id,
    })
    .from(topicProgress)
    .innerJoin(topics, eq(topicProgress.topicId, topics.id))
    .innerJoin(courses, eq(topics.courseId, courses.id))
    .where(eq(topicProgress.userId, userId))
    .orderBy(desc(topicProgress.lastAccessedAt))
    .limit(limit);
}

/**
 * Faculty / department / level names for a user in one query
 * (replaces three separate lookups).
 */
export async function getAcademicLabels(userId: string) {
  const [row] = await db
    .select({
      faculty: faculties.name,
      department: departments.name,
      level: academicLevels.name,
    })
    .from(users)
    .leftJoin(faculties, eq(users.facultyId, faculties.id))
    .leftJoin(departments, eq(users.departmentId, departments.id))
    .leftJoin(academicLevels, eq(users.levelId, academicLevels.id))
    .where(eq(users.id, userId))
    .limit(1);

  return row ?? { faculty: null, department: null, level: null };
}
