import { NextResponse } from "next/server";
import { mobileAuth, requireEntitled } from "@/lib/mobile/auth";
import { listPublishedExams, countUserAttempts, getInProgressAttempt } from "@/services/exams";

export async function GET() {
  const a = await mobileAuth();
  if (!a.ok) return a.response;
  const e = await requireEntitled(a.user);
  if (!e.ok) return e.response;
  const exams = await listPublishedExams();
  const out = await Promise.all(exams.map(async (ex) => ({
    ...ex,
    attemptsUsed: await countUserAttempts(a.user.id, ex.id),
    inProgressAttemptId: (await getInProgressAttempt(a.user.id, ex.id))?.id ?? null,
  })));
  return NextResponse.json({ exams: out });
}
