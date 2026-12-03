import { NextResponse } from "next/server";
import { mobileAuth, requireEntitled } from "@/lib/mobile/auth";
import { startExamAttempt, getExamQuestionsForAttempt } from "@/services/exams";

export async function POST(request: Request) {
  const a = await mobileAuth();
  if (!a.ok) return a.response;
  const e = await requireEntitled(a.user);
  if (!e.ok) return e.response;
  let body: any;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "INVALID_JSON", message: "Invalid request body." }, { status: 400 }); }
  if (!body?.examId) return NextResponse.json({ error: "INVALID_INPUT", message: "examId is required." }, { status: 422 });
  let attempt;
  try { attempt = await startExamAttempt({ userId: a.user.id, examId: body.examId }); }
  catch (err) {
    const m = err instanceof Error ? err.message : "ERROR";
    if (m === "NOT_ENOUGH_QUESTIONS") {
      return NextResponse.json(
        { error: "NOT_ENOUGH_QUESTIONS", message: "This exam isn't ready yet. Please check back soon." },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: m, message: m }, { status: 409 });
  }
  const questions = await getExamQuestionsForAttempt(attempt.id);
  return NextResponse.json({ attempt: { id: attempt.id, startedAt: attempt.startedAt.toISOString(), deadlineAt: attempt.deadlineAt.toISOString(), totalQuestions: attempt.totalQuestions }, questions });
}
