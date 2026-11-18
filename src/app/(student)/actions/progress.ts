"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/get-current-user";
import { hasActiveSubscription } from "@/lib/auth/subscription";
import { markTopicComplete, recordTopicAccess } from "@/services/learning";

export async function markCompleteAction(topicId: string, courseId: string) {
  const user = await requireUser();

  const entitled = await hasActiveSubscription(user.id);
  if (!entitled) {
    return { error: "Active subscription required." };
  }

  await markTopicComplete(user.id, topicId);
  revalidatePath(`/topics/${topicId}`);
  revalidatePath(`/courses/${courseId}`);
  revalidatePath("/dashboard");
  revalidatePath("/courses");
  return { success: true };
}

export async function recordAccessAction(topicId: string) {
  const user = await requireUser();
  await recordTopicAccess(user.id, topicId);
  return { success: true };
}
