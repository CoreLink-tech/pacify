import { NextResponse } from "next/server";
import { mobileAuth } from "@/lib/mobile/auth";
import { redeemActivationCode } from "@/services/subscriptions";
import { rateLimit } from "@/lib/security/rate-limit";
import { writeAuditLog } from "@/lib/security/audit";

export async function POST(request: Request) {
  const a = await mobileAuth();
  if (!a.ok) return a.response;
  const rl = await rateLimit({ key: `redeem:${a.user.id}`, limit: 10, windowMs: 15 * 60 * 1000 });
  if (!rl.ok) return NextResponse.json({ error: "RATE_LIMITED", message: "Too many attempts. Please wait a few minutes and try again." }, { status: 429 });
  let body: any;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "INVALID_JSON", message: "Invalid request body." }, { status: 400 }); }
  if (!body?.code) return NextResponse.json({ error: "INVALID_INPUT", message: "Enter a valid activation code." }, { status: 422 });
  const result = await redeemActivationCode({ userId: a.user.id, plainCode: body.code });
  if (!result.success) {
    await writeAuditLog({ actorId: a.user.id, action: "REDEEM_FAILED", entityType: "activation_code", details: { error: result.error } }).catch(() => {});
    return NextResponse.json({ error: result.error, message: result.message }, { status: 422 });
  }
  await writeAuditLog({ actorId: a.user.id, action: "REDEEM_SUCCESS", entityType: "subscription", entityId: result.subscriptionId }).catch(() => {});
  return NextResponse.json({ success: true, subscriptionId: result.subscriptionId });
}
