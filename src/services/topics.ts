import { eq, asc } from "drizzle-orm";
import { db } from "@/lib/db";
import { topics, learningMaterials, courses } from "@/database/schema";
import { createId } from "@/lib/utils/id";

function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 80);
}

export async function createTopic(data: {
  courseId: string;
  title: string;
  description?: string | null;
  order?: number;
  estimatedMinutes?: number | null;
}) {
  const id = createId("top");
  const slug = slugify(data.title) || id;

  const [row] = await db
    .insert(topics)
    .values({
      id,
      courseId: data.courseId,
      title: data.title.trim(),
      slug,
      description: data.description?.trim() || null,
      order: data.order ?? 0,
      estimatedMinutes: data.estimatedMinutes ?? null,
      status: "DRAFT",
    })
    .returning();
  return row;
}

export async function publishTopic(topicId: string) {
  const [row] = await db
    .update(topics)
    .set({ status: "PUBLISHED", updatedAt: new Date() })
    .where(eq(topics.id, topicId))
    .returning();
  return row;
}

export async function createLearningMaterial(data: {
  topicId: string;
  title: string;
  content: string;
  createdBy?: string | null;
}) {
  const id = createId("mat");
  const [row] = await db
    .insert(learningMaterials)
    .values({
      id,
      topicId: data.topicId,
      title: data.title.trim(),
      content: data.content,
      contentFormat: "markdown",
      status: "PUBLISHED",
      version: 1,
      createdBy: data.createdBy ?? null,
      publishedAt: new Date(),
    })
    .returning();
  return row;
}

export async function listTopicsWithCourse() {
  return db
    .select({
      id: topics.id,
      title: topics.title,
      slug: topics.slug,
      order: topics.order,
      status: topics.status,
      courseId: topics.courseId,
      courseCode: courses.code,
      courseTitle: courses.title,
    })
    .from(topics)
    .leftJoin(courses, eq(topics.courseId, courses.id))
    .orderBy(asc(courses.code), asc(topics.order));
}
