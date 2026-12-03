import { NextResponse } from "next/server";
import { mobileAuth, requireEntitled } from "@/lib/mobile/auth";
import { getPracticeQuestions, getTopicMeta, submitPracticeAttempt } from "@/services/cbt";
import { PRACTICE_LIMIT, filterAnswers, parsePracticeSubmit } from "@/lib/mobile/practice";
import { rateLimit } from "@/lib/security/rate-limit";

/**
 * POST /api/mobile/topics/{id}/practice/submit
 * Body: { answers: { "<questionId>": "<optionId>" }, timeSpentSeconds }
 *
 * The question set is re-derived on the server (same query as the GET), so a
 * client cannot choose which questions count toward its score. Answers for
 * questions outside the set are ignored.
 */
export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const a = await mobileAuth();
  if (!a.ok) return a.response;
  const e = await requireEntitled(a.user);
  if (!e.ok) return e.response;

  const rl = await rateLimit({ key: `practice:${a.user.id}`, limit: 60, windowMs: 15 * 60 * 1000 });
  if (!rl.ok) {
    return NextResponse.json(
      { error: "RATE_LIMITED", message: "Too many attempts. Please wait a few minutes and try again." },
      { status: 429 }
    );
  }

  const { id } = await ctx.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON", message: "Invalid request body." }, { status: 400 });
  }
  const parsed = parsePracticeSubmit(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: "INVALID_INPUT", message: parsed.message }, { status: 422 });
  }

  const topic = await getTopicMeta(id);
  if (!topic) {
    return NextResponse.json({ error: "NOT_FOUND", message: "Topic not found." }, { status: 404 });
  }

  const questions = await getPracticeQuestions(id, PRACTICE_LIMIT);
  if (questions.length === 0) {
    return NextResponse.json(
      { error: "NO_QUESTIONS", message: "This topic has no practice questions yet." },
      { status: 422 }
    );
  }
  const questionIds = questions.map((q) => q.id);

  const result = await submitPracticeAttempt({
    userId: a.user.id,
    topicId: id,
    courseId: topic.courseId,
    answers: filterAnswers(parsed.value.answers, questionIds),
    questionIds,
    timeSpentSeconds: parsed.value.timeSpentSeconds,
  });

  return NextResponse.json({ result });
}
