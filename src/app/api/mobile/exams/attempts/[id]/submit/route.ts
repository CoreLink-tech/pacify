import { NextResponse } from "next/server";
import { mobileAuth, requireEntitled } from "@/lib/mobile/auth";
import { submitExamAttempt, getExamAttemptResult } from "@/services/exams";

export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const a = await mobileAuth();
  if (!a.ok) return a.response;
  const e = await requireEntitled(a.user);
  if (!e.ok) return e.response;
  const { id } = await ctx.params;
  let body: any;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "INVALID_JSON", message: "Invalid request body." }, { status: 400 }); }
  try {
    await submitExamAttempt({ attemptId: id, userId: a.user.id, answers: body?.answers ?? {}, auto: Boolean(body?.auto) });
  } catch (err) {
    const m = err instanceof Error ? err.message : "ERROR";
    return NextResponse.json({ error: m, message: m }, { status: 409 });
  }
  const result = await getExamAttemptResult(id, a.user.id);
  return NextResponse.json({ result });
}
