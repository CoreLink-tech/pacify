import { NextResponse } from "next/server";
import { mobileAuth, requireEntitled } from "@/lib/mobile/auth";
import { getExamination, countUserAttempts, getInProgressAttempt } from "@/services/exams";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const a = await mobileAuth();
  if (!a.ok) return a.response;
  const e = await requireEntitled(a.user);
  if (!e.ok) return e.response;
  const { id } = await ctx.params;
  const exam = await getExamination(id);
  if (!exam || exam.status !== "PUBLISHED") return NextResponse.json({ error: "NOT_FOUND", message: "Exam not found." }, { status: 404 });
  return NextResponse.json({
    exam,
    attemptsUsed: await countUserAttempts(a.user.id, id),
    inProgress: await getInProgressAttempt(a.user.id, id),
  });
}
