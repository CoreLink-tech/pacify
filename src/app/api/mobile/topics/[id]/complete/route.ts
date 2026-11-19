import { NextResponse } from "next/server";
import { mobileAuth, requireEntitled } from "@/lib/mobile/auth";
import { markTopicComplete } from "@/services/learning";

export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const a = await mobileAuth();
  if (!a.ok) return a.response;
  const e = await requireEntitled(a.user);
  if (!e.ok) return e.response;
  const { id } = await ctx.params;
  const row = await markTopicComplete(a.user.id, id);
  if (!row) return NextResponse.json({ error: "NOT_FOUND", message: "Topic not found." }, { status: 404 });
  return NextResponse.json({ ok: true, isCompleted: true, completedAt: row.completedAt?.toISOString?.() ?? null });
}
