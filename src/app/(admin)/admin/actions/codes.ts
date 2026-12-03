"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/get-current-user";
import {
  generateActivationCodes,
  getActiveSemester,
} from "@/services/subscriptions";
import { rateLimit } from "@/lib/security/rate-limit";
import { writeAuditLog } from "@/lib/security/audit";

const schema = z.object({
  quantity: z.coerce.number().int().min(1).max(200),
  notes: z.string().max(200).optional().nullable(),
});

export type GenerateCodesState = {
  error?: string;
  success?: boolean;
  codes?: string[];
  batchId?: string;
};

export async function generateCodesAction(
  _prev: GenerateCodesState,
  formData: FormData
): Promise<GenerateCodesState> {
  const admin = await requireAdmin();

  const rl = await rateLimit({
    key: `gen-codes:${admin.id}`,
    limit: 20,
    windowMs: 60 * 60 * 1000,
  });
  if (!rl.ok) {
    return { error: "Rate limit exceeded. Try again later." };
  }

  const parsed = schema.safeParse({
    quantity: formData.get("quantity"),
    notes: formData.get("notes") || null,
  });

  if (!parsed.success) {
    return { error: parsed.error.errors[0]?.message ?? "Invalid input" };
  }

  const semester = await getActiveSemester();
  if (!semester) {
    return {
      error: "No active semester. Seed or create a semester first.",
    };
  }

  try {
    const { batchId, codes } = await generateActivationCodes({
      semesterId: semester.id,
      quantity: parsed.data.quantity,
      createdBy: admin.id,
      notes: parsed.data.notes,
    });

    await writeAuditLog({
      actorId: admin.id,
      action: "GENERATE_ACTIVATION_CODES",
      entityType: "activation_code_batch",
      entityId: batchId,
      details: { quantity: codes.length, semesterId: semester.id },
    });

    revalidatePath("/admin/codes");
    revalidatePath("/admin");

    return { success: true, codes, batchId };
  } catch (err) {
    console.error(err);
    return { error: "Failed to generate codes." };
  }
}
