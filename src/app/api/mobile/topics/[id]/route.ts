import { NextResponse } from "next/server";
import { mobileAuth, requireEntitled } from "@/lib/mobile/auth";
import { getTopicForStudent, recordTopicAccess } from "@/services/learning";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const a = await mobileAuth();
  if (!a.ok) return a.response;
  const e = await requireEntitled(a.user);
  if (!e.ok) return e.response;
  const { id } = await ctx.params;
  const data = await getTopicForStudent(id, a.user.id);
  if (!data) return NextResponse.json({ error: "NOT_FOUND", message: "Topic not found." }, { status: 404 });
  await recordTopicAccess(a.user.id, id);
  return NextResponse.json(data);
}
