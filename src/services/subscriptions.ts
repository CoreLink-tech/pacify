import { eq, and, desc, count, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  activationCodes,
  subscriptions,
  semesters,
  academicSessions,
  users,
} from "@/database/schema";
import { createId } from "@/lib/utils/id";
import {
  generatePlainActivationCode,
  hashActivationCode,
  codePrefix,
  normalizeCodeInput,
} from "@/lib/utils/activation-code";

export async function getActiveSemester() {
  // Deterministic when multiple rows are marked active: newest wins.
  // Nothing in the app currently enforces a single active semester.
  const [row] = await db
    .select({
      id: semesters.id,
      name: semesters.name,
      code: semesters.code,
      priceNaira: semesters.priceNaira,
      isActive: semesters.isActive,
      sessionId: semesters.sessionId,
      sessionName: academicSessions.name,
    })
    .from(semesters)
    .leftJoin(academicSessions, eq(semesters.sessionId, academicSessions.id))
    .where(eq(semesters.isActive, true))
    .orderBy(desc(semesters.createdAt))
    .limit(1);
  return row ?? null;
}

export async function getUserSubscriptionForSemester(
  userId: string,
  semesterId: string
) {
  const [sub] = await db
    .select()
    .from(subscriptions)
    .where(
      and(
        eq(subscriptions.userId, userId),
        eq(subscriptions.semesterId, semesterId)
      )
    )
    .limit(1);
  return sub ?? null;
}

/**
 * Generate N activation codes for a semester.
 * Returns plain codes ONCE — only hashes are stored.
 */
export async function generateActivationCodes(params: {
  semesterId: string;
  quantity: number;
  createdBy: string;
  notes?: string | null;
}) {
  const { semesterId, quantity, createdBy, notes } = params;
  if (quantity < 1 || quantity > 200) {
    throw new Error("Quantity must be between 1 and 200");
  }

  const batchId = createId("batch");
  const plainCodes: string[] = [];

  for (let i = 0; i < quantity; i++) {
    let plain = generatePlainActivationCode();
    let hash = hashActivationCode(plain);
    // Extremely unlikely collision loop
    let tries = 0;
    while (tries < 5) {
      const existing = await db
        .select({ id: activationCodes.id })
        .from(activationCodes)
        .where(eq(activationCodes.codeHash, hash))
        .limit(1);
      if (existing.length === 0) break;
      plain = generatePlainActivationCode();
      hash = hashActivationCode(plain);
      tries++;
    }

    await db.insert(activationCodes).values({
      id: createId("code"),
      codeHash: hash,
      codePrefix: codePrefix(plain),
      semesterId,
      status: "AVAILABLE",
      createdBy,
      batchId,
      notes: notes ?? null,
    });

    plainCodes.push(plain);
  }

  return { batchId, codes: plainCodes };
}

export type RedeemResult =
  | { success: true; subscriptionId: string }
  | {
      success: false;
      error:
        | "INVALID_CODE"
        | "ALREADY_REDEEMED"
        | "WRONG_SEMESTER"
        | "ALREADY_SUBSCRIBED"
        | "NO_ACTIVE_SEMESTER"
        | "REVOKED"
        | "UNKNOWN";
      message: string;
    };

/**
 * Atomically redeem an activation code for the current active semester.
 * Race-safe: only one redeem succeeds per code.
 * Claim + subscription write run in one transaction so a failed subscription
 * write leaves the code AVAILABLE.
 */
export async function redeemActivationCode(params: {
  userId: string;
  plainCode: string;
}): Promise<RedeemResult> {
  const plain = normalizeCodeInput(params.plainCode);
  if (!plain || plain.length < 8) {
    return {
      success: false,
      error: "INVALID_CODE",
      message: "Please enter a valid activation code.",
    };
  }

  const hash = hashActivationCode(plain);

  const activeSemester = await getActiveSemester();
  if (!activeSemester) {
    return {
      success: false,
      error: "NO_ACTIVE_SEMESTER",
      message: "No active semester is configured. Contact support.",
    };
  }

  // Already subscribed for this semester?
  const existingSub = await getUserSubscriptionForSemester(
    params.userId,
    activeSemester.id
  );
  if (existingSub?.status === "ACTIVE") {
    return {
      success: false,
      error: "ALREADY_SUBSCRIBED",
      message: "You already have an active subscription for this semester.",
    };
  }

  const [codeRow] = await db
    .select()
    .from(activationCodes)
    .where(eq(activationCodes.codeHash, hash))
    .limit(1);

  if (!codeRow) {
    return {
      success: false,
      error: "INVALID_CODE",
      message: "This activation code is not valid.",
    };
  }

  if (codeRow.status === "REDEEMED") {
    return {
      success: false,
      error: "ALREADY_REDEEMED",
      message: "This activation code has already been used.",
    };
  }

  if (codeRow.status === "REVOKED" || codeRow.status === "EXPIRED") {
    return {
      success: false,
      error: "REVOKED",
      message: "This activation code is no longer valid.",
    };
  }

  if (codeRow.semesterId !== activeSemester.id) {
    return {
      success: false,
      error: "WRONG_SEMESTER",
      message: "This code is not valid for the current semester.",
    };
  }

  try {
    // Claim the code and write/reactivate the subscription in one transaction.
    // If the subscription write fails (or the unique index fires), the claim
    // is rolled back and the code stays AVAILABLE.
    const result = await db.transaction(async (tx) => {
      const claimed = await tx
        .update(activationCodes)
        .set({
          status: "REDEEMED",
          redeemedBy: params.userId,
          redeemedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(activationCodes.id, codeRow.id),
            eq(activationCodes.status, "AVAILABLE")
          )
        )
        .returning({ id: activationCodes.id });

      if (claimed.length === 0) {
        // Lost race on the code itself
        return {
          success: false as const,
          error: "ALREADY_REDEEMED" as const,
          message: "This activation code has already been used.",
        };
      }

      if (existingSub) {
        await tx
          .update(subscriptions)
          .set({
            status: "ACTIVE",
            activationCodeId: codeRow.id,
            activatedAt: new Date(),
            revokedAt: null,
            updatedAt: new Date(),
          })
          .where(eq(subscriptions.id, existingSub.id));

        return {
          success: true as const,
          subscriptionId: existingSub.id,
        };
      }

      const subscriptionId = createId("sub");
      await tx.insert(subscriptions).values({
        id: subscriptionId,
        userId: params.userId,
        semesterId: activeSemester.id,
        status: "ACTIVE",
        activationCodeId: codeRow.id,
        activatedAt: new Date(),
      });

      return { success: true as const, subscriptionId };
    });

    return result;
  } catch (err) {
    // Concurrent insert for the same (user_id, semester_id) hits the unique
    // index. The transaction has already rolled back, so the code is still
    // AVAILABLE and must not be reported as burned.
    const message = err instanceof Error ? err.message : String(err);
    if (
      message.includes("UNIQUE constraint failed") ||
      message.includes("subscriptions_user_semester")
    ) {
      return {
        success: false,
        error: "ALREADY_SUBSCRIBED",
        message: "You already have an active subscription for this semester.",
      };
    }
    console.error("redeemActivationCode transaction error:", err);
    return {
      success: false,
      error: "UNKNOWN",
      message: "Could not redeem the code. Please try again.",
    };
  }
}

export async function listActivationCodes(limit = 100) {
  return db
    .select({
      id: activationCodes.id,
      codePrefix: activationCodes.codePrefix,
      status: activationCodes.status,
      semesterId: activationCodes.semesterId,
      batchId: activationCodes.batchId,
      redeemedAt: activationCodes.redeemedAt,
      createdAt: activationCodes.createdAt,
      redeemedByEmail: users.email,
      semesterName: semesters.name,
    })
    .from(activationCodes)
    .leftJoin(users, eq(activationCodes.redeemedBy, users.id))
    .leftJoin(semesters, eq(activationCodes.semesterId, semesters.id))
    .orderBy(desc(activationCodes.createdAt))
    .limit(limit);
}

export async function getCodeStats() {
  const [total] = await db
    .select({ value: count() })
    .from(activationCodes);
  const [available] = await db
    .select({ value: count() })
    .from(activationCodes)
    .where(eq(activationCodes.status, "AVAILABLE"));
  const [redeemed] = await db
    .select({ value: count() })
    .from(activationCodes)
    .where(eq(activationCodes.status, "REDEEMED"));
  const [activeSubs] = await db
    .select({ value: count() })
    .from(subscriptions)
    .where(eq(subscriptions.status, "ACTIVE"));

  return {
    total: total?.value ?? 0,
    available: available?.value ?? 0,
    redeemed: redeemed?.value ?? 0,
    activeSubscriptions: activeSubs?.value ?? 0,
  };
}
