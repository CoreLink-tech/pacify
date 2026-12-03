"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/get-current-user";
import { redeemActivationCode } from "@/services/subscriptions";
import { rateLimit } from "@/lib/security/rate-limit";
import { writeAuditLog } from "@/lib/security/audit";

export type RedeemState = {
  error?: string;
  success?: boolean;
};

export async function redeemCodeAction(
  _prev: RedeemState,
  formData: FormData
): Promise<RedeemState> {
  const user = await requireUser();

  const rl = await rateLimit({
    key: `redeem:${user.id}`,
    limit: 10,
    windowMs: 15 * 60 * 1000,
  });
  if (!rl.ok) {
    return {
      error: "Too many attempts. Please wait a few minutes and try again.",
    };
  }

  const code = (formData.get("code") as string) || "";

  const result = await redeemActivationCode({
    userId: user.id,
    plainCode: code,
  });

  if (!result.success) {
    await writeAuditLog({
      actorId: user.id,
      action: "REDEEM_FAILED",
      entityType: "activation_code",
      details: { error: result.error },
    });
    return { error: result.message };
  }

  await writeAuditLog({
    actorId: user.id,
    action: "REDEEM_SUCCESS",
    entityType: "subscription",
    entityId: result.subscriptionId,
  });

  revalidatePath("/subscription");
  revalidatePath("/dashboard");
  revalidatePath("/courses");
  return { success: true };
}
