"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/get-current-user";
import {
  createTopic,
  publishTopic,
  createLearningMaterial,
} from "@/services/topics";

const topicSchema = z.object({
  courseId: z.string().min(1),
  title: z.string().min(2).max(200),
  description: z.string().max(500).optional().nullable(),
  order: z.coerce.number().int().min(0).optional(),
  estimatedMinutes: z.coerce.number().int().min(1).max(300).optional().nullable(),
});

const materialSchema = z.object({
  topicId: z.string().min(1),
  title: z.string().min(2).max(200),
  content: z.string().min(10, "Content is too short"),
});

export type TopicActionState = { error?: string; success?: boolean };

export async function createTopicAction(
  _prev: TopicActionState,
  formData: FormData
): Promise<TopicActionState> {
  await requireAdmin();
  const parsed = topicSchema.safeParse({
    courseId: formData.get("courseId"),
    title: formData.get("title"),
    description: formData.get("description") || null,
    order: formData.get("order") || 0,
    estimatedMinutes: formData.get("estimatedMinutes") || null,
  });
  if (!parsed.success) {
    return { error: parsed.error.errors[0]?.message ?? "Invalid input" };
  }
  try {
    await createTopic(parsed.data);
    revalidatePath("/admin/topics");
    revalidatePath("/admin");
    return { success: true };
  } catch {
    return { error: "Failed to create topic." };
  }
}

export async function publishTopicAction(topicId: string): Promise<TopicActionState> {
  await requireAdmin();
  try {
    await publishTopic(topicId);
    revalidatePath("/admin/topics");
    revalidatePath("/courses");
    return { success: true };
  } catch {
    return { error: "Failed to publish topic." };
  }
}

export async function createMaterialAction(
  _prev: TopicActionState,
  formData: FormData
): Promise<TopicActionState> {
  const user = await requireAdmin();
  const parsed = materialSchema.safeParse({
    topicId: formData.get("topicId"),
    title: formData.get("title"),
    content: formData.get("content"),
  });
  if (!parsed.success) {
    return { error: parsed.error.errors[0]?.message ?? "Invalid input" };
  }
  try {
    await createLearningMaterial({
      ...parsed.data,
      createdBy: user.id,
    });
    // Also publish the topic so students can see it
    await publishTopic(parsed.data.topicId);
    revalidatePath("/admin/topics");
    revalidatePath("/courses");
    revalidatePath(`/topics/${parsed.data.topicId}`);
    return { success: true };
  } catch {
    return { error: "Failed to save material." };
  }
}
