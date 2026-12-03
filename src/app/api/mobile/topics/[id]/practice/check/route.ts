import { NextResponse } from "next/server";
import { mobileAuth, requireEntitled } from "@/lib/mobile/auth";
import { checkPracticeAnswer } from "@/services/cbt";
import { rateLimit } from "@/lib/security/rate-limit";

/**
 * POST /api/mobile/topics/{id}/practice/check
 * Body: { questionId, optionId }
 * Instant feedback; never answers EXAM-only questions.
 */
export async function POST(
  request: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const a = await mobileAuth();
  if (!a.ok) return a.response;
  const e = await requireEntitled(a.user);
  if (!e.ok) return e.response;

  const rl = await rateLimit({
    key: `practice-check:${a.user.id}`,
    limit: 300,
    windowMs: 15 * 60 * 1000,
  });
  if (!rl.ok) {
    return NextResponse.json(
      { error: "RATE_LIMITED", message: "Too many checks. Please wait a moment." },
      { status: 429 }
    );
  }

  const { id: topicId } = await ctx.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON", message: "Invalid request body." }, { status: 400 });
  }
  const raw = body as Record<string, unknown>;
  const questionId = typeof raw.questionId === "string" ? raw.questionId : "";
  const optionId = typeof raw.optionId === "string" ? raw.optionId : "";
  if (!questionId || !optionId) {
    return NextResponse.json(
      { error: "INVALID_INPUT", message: "questionId and optionId are required." },
      { status: 422 }
    );
  }

  const result = await checkPracticeAnswer({ topicId, questionId, optionId });
  if (!result.ok) {
    const status = result.error.includes("belong") ? 422 : 404;
    return NextResponse.json({ error: "CHECK_FAILED", message: result.error }, { status });
  }

  return NextResponse.json({
    isCorrect: result.isCorrect,
    correctOptionId: result.correctOptionId,
    explanation: result.explanation,
  });
}
