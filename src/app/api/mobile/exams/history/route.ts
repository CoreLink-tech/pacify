import { NextResponse } from "next/server";
import { mobileAuth } from "@/lib/mobile/auth";
import { getUserExamHistory } from "@/services/exams";

export async function GET() {
  const a = await mobileAuth();
  if (!a.ok) return a.response;
  const history = await getUserExamHistory(a.user.id);
  return NextResponse.json({ history });
}
