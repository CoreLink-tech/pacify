import { NextResponse } from "next/server";
import { mobileAuth, requireEntitled } from "@/lib/mobile/auth";
import { getPracticeQuestions, getTopicMeta } from "@/services/cbt";
import { PRACTICE_LIMIT } from "@/lib/mobile/practice";

/**
 * GET /api/mobile/topics/{id}/practice
 * Practice questions for a topic. Options never include the correct flag;
 * correctness is only revealed by the submit endpoint after grading.
 */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const a = await mobileAuth();
  if (!a.ok) return a.response;
  const e = await requireEntitled(a.user);
  if (!e.ok) return e.response;

  const { id } = await ctx.params;
  const topic = await getTopicMeta(id);
  if (!topic) {
    return NextResponse.json({ error: "NOT_FOUND", message: "Topic not found." }, { status: 404 });
  }

  const questions = await getPracticeQuestions(id, PRACTICE_LIMIT);

  return NextResponse.json({
    topic: {
      id: topic.id,
      title: topic.title,
      courseId: topic.courseId,
      courseCode: topic.courseCode,
      courseTitle: topic.courseTitle,
    },
    questions: questions.map((q) => ({
      id: q.id,
      questionText: q.questionText,
      difficulty: q.difficulty,
      options: q.options.map((o) => ({ id: o.id, optionText: o.optionText, order: o.order })),
    })),
  });
}
