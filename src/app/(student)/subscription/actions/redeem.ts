"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/get-current-user";
import { redeemActivationCode } from "@/services/subscriptions";

export type RedeemState = {
  error?: string;
  success?: boolean;
};

export async function redeemCodeAction(
  _prev: RedeemState,
  formData: FormData
): Promise<RedeemState> {
  const user = await requireUser();
  const code = (formData.get("code") as string) || "";

  const result = await redeemActivationCode({
    userId: user.id,
    plainCode: code,
  });

  if (!result.success) {
    return { error: result.message };
  }

  revalidatePath("/subscription");
  revalidatePath("/dashboard");
  revalidatePath("/courses");
  return { success: true };
}
