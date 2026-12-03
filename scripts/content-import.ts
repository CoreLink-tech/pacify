/**
 * PACIFY content importer.
 * Usage: npm run content:import -- <file.json> [--dry-run] [--archive-missing] [--yes]
 */
import { readFileSync, existsSync } from "fs";
import { resolve } from "path";
import { z } from "zod";
import { eq, and, inArray } from "drizzle-orm";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "../src/database/schema";

const {
  courses,
  topics,
  learningMaterials,
  questions,
  questionOptions,
  examinations,
} = schema;

// ── CLI ──────────────────────────────────────────────────────────────
const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith("--")));
const fileArg = args.find((a) => !a.startsWith("--"));
const dryRun = flags.has("--dry-run");
const archiveMissing = flags.has("--archive-missing");
const yes = flags.has("--yes");

if (!fileArg) {
  console.error("Usage: npm run content:import -- <file.json> [--dry-run] [--archive-missing] [--yes]");
  process.exit(1);
}
const filePath = resolve(fileArg);
if (!existsSync(filePath)) {
  console.error(`File not found: ${filePath}`);
  process.exit(1);
}

// ── Zod schema ───────────────────────────────────────────────────────
const difficultySchema = z.enum(["EASY", "MEDIUM", "HARD"]);

const questionSchema = z.object({
  key: z.string().min(1).max(80),
  text: z.string().min(5),
  options: z.array(z.string().min(1)).length(4),
  correct: z.number().int().min(0).max(3),
  explanation: z.string().min(1),
  difficulty: difficultySchema.default("MEDIUM"),
});

const topicSchema = z.object({
  slug: z
    .string()
    .min(1)
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "slug must be kebab-case"),
  title: z.string().min(1),
  order: z.number().int().positive().default(1),
  description: z.string().optional(),
  estimatedMinutes: z.number().int().positive().optional(),
  notes: z.string().optional(),
  quiz: z.array(questionSchema).default([]),
});

const examPoolSchema = questionSchema.extend({
  topicSlug: z.string().min(1),
});

const examSchema = z.object({
  title: z.string().min(1),
  questionCount: z.number().int().positive(),
  durationMinutes: z.number().int().positive(),
  passingScore: z.number().min(0).max(100).default(50),
  maxAttempts: z.number().int().min(0).default(0),
});

const fileSchema = z.object({
  course: z.object({ code: z.string().min(1) }),
  source: z
    .enum(["OFFICIAL_PAST_QUESTION", "ADMIN_CREATED", "AI_GENERATED_PRACTICE"])
    .default("AI_GENERATED_PRACTICE"),
  topics: z.array(topicSchema).min(1),
  examPool: z.array(examPoolSchema).default([]),
  exam: examSchema.optional(),
});

type ContentFile = z.infer<typeof fileSchema>;

function validateBusinessRules(data: ContentFile): string[] {
  const errors: string[] = [];
  const warnings: string[] = [];

  const keys = new Set<string>();
  const texts = new Map<string, string>(); // lower text -> key

  const checkQ = (q: { key: string; text: string; options: string[]; correct: number }, where: string) => {
    if (keys.has(q.key)) errors.push(`Duplicate key "${q.key}" (${where})`);
    keys.add(q.key);

    const lower = q.text.trim().toLowerCase();
    if (texts.has(lower)) {
      errors.push(
        `Duplicate question text (case-insensitive) for keys "${texts.get(lower)}" and "${q.key}"`
      );
    }
    texts.set(lower, q.key);

    const trimmed = q.options.map((o) => o.trim());
    if (trimmed.some((o) => !o)) errors.push(`Empty option in "${q.key}"`);
    if (new Set(trimmed.map((o) => o.toLowerCase())).size !== 4) {
      errors.push(`Options must be distinct in "${q.key}"`);
    }
    for (const o of trimmed) {
      if (/^[A-Da-d][.)]\s/.test(o)) {
        errors.push(`Option in "${q.key}" must not start with an A./B. style label: "${o}"`);
      }
    }
    if (q.correct < 0 || q.correct > 3) {
      errors.push(`correct out of range in "${q.key}"`);
    }
  };

  const topicSlugs = new Set(data.topics.map((t) => t.slug));
  for (const t of data.topics) {
    for (const q of t.quiz) checkQ(q, `topic ${t.slug} quiz`);
    if (t.quiz.length < 5) {
      warnings.push(`Topic "${t.slug}" has only ${t.quiz.length} quiz question(s) (recommend ≥ 5)`);
    }
  }
  for (const q of data.examPool) {
    checkQ(q, "examPool");
    if (!topicSlugs.has(q.topicSlug)) {
      errors.push(`examPool key "${q.key}" references unknown topicSlug "${q.topicSlug}"`);
    }
  }

  if (data.exam) {
    const need = data.exam.questionCount * 3;
    if (data.examPool.length < need) {
      errors.push(
        `examPool has ${data.examPool.length} questions; need at least ${need} (3 × questionCount ${data.exam.questionCount})`
      );
    }
  }

  for (const w of warnings) console.warn("⚠", w);
  return errors;
}

// ── IDs ──────────────────────────────────────────────────────────────
function courseTag(code: string) {
  return code.toLowerCase().replace(/[^a-z0-9]/g, "");
}
function topicId(code: string, slug: string) {
  return `top_${courseTag(code)}_${slug}`;
}
function questionId(code: string, key: string) {
  return `q_${courseTag(code)}_${key}`;
}
function optionId(qId: string, index: number) {
  return `${qId}_o${index}`;
}
function materialId(tId: string) {
  return `mat_${tId}`;
}
function examId(code: string) {
  return `exam_${courseTag(code)}_mock`;
}

// ── DB ───────────────────────────────────────────────────────────────
const url = process.env.TURSO_DATABASE_URL || "file:local.db";
const authToken = process.env.TURSO_AUTH_TOKEN || undefined;
const isRemote = url.startsWith("libsql://") || url.startsWith("https://");

console.log(`Target DB: ${url}`);
if (isRemote && !dryRun && !yes) {
  console.error("Refusing to write to a remote database without --yes.");
  process.exit(1);
}

const client = createClient({ url, authToken });
const db = drizzle(client, { schema });

// ── Main ─────────────────────────────────────────────────────────────
async function main() {
  const raw = JSON.parse(readFileSync(filePath, "utf8"));
  const parsed = fileSchema.safeParse(raw);
  if (!parsed.success) {
    console.error("Schema validation failed:");
    for (const i of parsed.error.issues) {
      console.error(`  - ${i.path.join(".")}: ${i.message}`);
    }
    process.exit(1);
  }
  const data = parsed.data;
  const biz = validateBusinessRules(data);
  if (biz.length) {
    console.error("Business rule validation failed:");
    for (const e of biz) console.error(`  - ${e}`);
    process.exit(1);
  }

  const code = data.course.code.toUpperCase();
  const [course] = await db
    .select()
    .from(courses)
    .where(eq(courses.code, code))
    .limit(1);
  if (!course) {
    console.error(`Course "${code}" does not exist. Create it first (seed or admin).`);
    process.exit(1);
  }

  const quizCount = data.topics.reduce((n, t) => n + t.quiz.length, 0);
  console.log(
    `Course ${code} (${course.id}): ${data.topics.length} topics, ${quizCount} quiz Qs, ${data.examPool.length} exam-pool Qs` +
      (data.exam ? `, exam ${data.exam.questionCount}q / ${data.exam.durationMinutes}min` : "")
  );

  if (dryRun) {
    console.log("Dry run — no writes.");
    process.exit(0);
  }

  const now = new Date();
  const seenTopicIds: string[] = [];
  const seenQuestionIds: string[] = [];

  for (const t of data.topics) {
    const tId = topicId(code, t.slug);
    seenTopicIds.push(tId);

    const existing = await db.select().from(topics).where(eq(topics.id, tId)).limit(1);
    if (existing.length) {
      await db
        .update(topics)
        .set({
          title: t.title,
          slug: t.slug,
          order: t.order,
          description: t.description ?? null,
          estimatedMinutes: t.estimatedMinutes ?? null,
          status: "PUBLISHED",
          updatedAt: now,
        })
        .where(eq(topics.id, tId));
    } else {
      // Match by (courseId, slug) in case an older seed used a different id
      const bySlug = await db
        .select()
        .from(topics)
        .where(and(eq(topics.courseId, course.id), eq(topics.slug, t.slug)))
        .limit(1);
      if (bySlug.length) {
        await db
          .update(topics)
          .set({
            title: t.title,
            order: t.order,
            description: t.description ?? null,
            estimatedMinutes: t.estimatedMinutes ?? null,
            status: "PUBLISHED",
            updatedAt: now,
          })
          .where(eq(topics.id, bySlug[0]!.id));
        // Keep the existing id for materials/questions linkage in this run
        seenTopicIds[seenTopicIds.length - 1] = bySlug[0]!.id;
      } else {
        await db.insert(topics).values({
          id: tId,
          courseId: course.id,
          title: t.title,
          slug: t.slug,
          order: t.order,
          description: t.description ?? null,
          estimatedMinutes: t.estimatedMinutes ?? null,
          status: "PUBLISHED",
        });
      }
    }

    const resolvedTopicId = seenTopicIds[seenTopicIds.length - 1]!;

    if (t.notes && t.notes.trim()) {
      const mId = materialId(resolvedTopicId);
      const [mat] = await db
        .select()
        .from(learningMaterials)
        .where(eq(learningMaterials.id, mId))
        .limit(1);
      if (mat) {
        const version = mat.content !== t.notes ? mat.version + 1 : mat.version;
        await db
          .update(learningMaterials)
          .set({
            title: t.title,
            content: t.notes,
            contentFormat: "markdown",
            status: "PUBLISHED",
            version,
            publishedAt: now,
            updatedAt: now,
          })
          .where(eq(learningMaterials.id, mId));
      } else {
        // Also try by topicId
        const [byTopic] = await db
          .select()
          .from(learningMaterials)
          .where(eq(learningMaterials.topicId, resolvedTopicId))
          .limit(1);
        if (byTopic) {
          const version = byTopic.content !== t.notes ? byTopic.version + 1 : byTopic.version;
          await db
            .update(learningMaterials)
            .set({
              title: t.title,
              content: t.notes,
              contentFormat: "markdown",
              status: "PUBLISHED",
              version,
              publishedAt: now,
              updatedAt: now,
            })
            .where(eq(learningMaterials.id, byTopic.id));
        } else {
          await db.insert(learningMaterials).values({
            id: mId,
            topicId: resolvedTopicId,
            title: t.title,
            content: t.notes,
            contentFormat: "markdown",
            status: "PUBLISHED",
            version: 1,
            publishedAt: now,
          });
        }
      }
    }

    for (const q of t.quiz) {
      await upsertQuestion({
        code,
        courseId: course.id,
        topicId: resolvedTopicId,
        q,
        usage: "PRACTICE",
        source: data.source,
        now,
        seenQuestionIds,
      });
    }
  }

  for (const q of data.examPool) {
    const tId =
      seenTopicIds[
        data.topics.findIndex((t) => t.slug === q.topicSlug)
      ] ?? topicId(code, q.topicSlug);
    await upsertQuestion({
      code,
      courseId: course.id,
      topicId: tId,
      q,
      usage: "EXAM",
      source: data.source,
      now,
      seenQuestionIds,
    });
  }

  if (data.exam) {
    const eId = examId(code);
    const [ex] = await db.select().from(examinations).where(eq(examinations.id, eId)).limit(1);
    const values = {
      title: data.exam.title,
      courseId: course.id,
      durationMinutes: data.exam.durationMinutes,
      totalQuestions: data.exam.questionCount,
      passingScore: data.exam.passingScore,
      maxAttempts: data.exam.maxAttempts,
      drawFromPool: true,
      status: "PUBLISHED" as const,
      updatedAt: now,
    };
    if (ex) {
      await db.update(examinations).set(values).where(eq(examinations.id, eId));
    } else {
      await db.insert(examinations).values({ id: eId, ...values });
    }
    console.log(`Exam upserted: ${eId}`);
  }

  if (archiveMissing) {
    // Archive topics for this course not in the file
    const allTopics = await db
      .select({ id: topics.id })
      .from(topics)
      .where(eq(topics.courseId, course.id));
    const keep = new Set(seenTopicIds);
    for (const row of allTopics) {
      if (!keep.has(row.id)) {
        await db
          .update(topics)
          .set({ status: "ARCHIVED", updatedAt: now })
          .where(eq(topics.id, row.id));
      }
    }
    // Archive questions for this course not in the file
    const allQs = await db
      .select({ id: questions.id })
      .from(questions)
      .where(eq(questions.courseId, course.id));
    const keepQ = new Set(seenQuestionIds);
    for (const row of allQs) {
      if (!keepQ.has(row.id)) {
        await db
          .update(questions)
          .set({ status: "ARCHIVED", updatedAt: now })
          .where(eq(questions.id, row.id));
      }
    }
    console.log("Archived missing topics/questions for this course.");
  }

  console.log(`Import complete: ${seenTopicIds.length} topics, ${seenQuestionIds.length} questions.`);
}

async function upsertQuestion(params: {
  code: string;
  courseId: string;
  topicId: string;
  q: { key: string; text: string; options: string[]; correct: number; explanation: string; difficulty: "EASY" | "MEDIUM" | "HARD" };
  usage: "PRACTICE" | "EXAM" | "BOTH";
  source: "OFFICIAL_PAST_QUESTION" | "ADMIN_CREATED" | "AI_GENERATED_PRACTICE";
  now: Date;
  seenQuestionIds: string[];
}) {
  const qId = questionId(params.code, params.q.key);
  params.seenQuestionIds.push(qId);

  const [existing] = await db.select().from(questions).where(eq(questions.id, qId)).limit(1);
  if (existing) {
    await db
      .update(questions)
      .set({
        courseId: params.courseId,
        topicId: params.topicId,
        questionText: params.q.text,
        explanation: params.q.explanation,
        difficulty: params.q.difficulty,
        source: params.source,
        usage: params.usage,
        status: "PUBLISHED",
        updatedAt: params.now,
      })
      .where(eq(questions.id, qId));
    // Replace options
    await db.delete(questionOptions).where(eq(questionOptions.questionId, qId));
  } else {
    await db.insert(questions).values({
      id: qId,
      courseId: params.courseId,
      topicId: params.topicId,
      questionText: params.q.text,
      explanation: params.q.explanation,
      difficulty: params.q.difficulty,
      source: params.source,
      usage: params.usage,
      status: "PUBLISHED",
    });
  }

  await db.insert(questionOptions).values(
    params.q.options.map((text, i) => ({
      id: optionId(qId, i),
      questionId: qId,
      optionText: text,
      isCorrect: i === params.q.correct,
      order: i,
    }))
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
