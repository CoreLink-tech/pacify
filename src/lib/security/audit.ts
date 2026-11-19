import { db } from "@/lib/db";
import { auditLogs } from "@/database/schema";
import { createId } from "@/lib/utils/id";

export async function writeAuditLog(params: {
  actorId?: string | null;
  action: string;
  entityType?: string;
  entityId?: string;
  details?: Record<string, unknown>;
}) {
  try {
    await db.insert(auditLogs).values({
      id: createId("audit"),
      actorId: params.actorId ?? null,
      action: params.action,
      entityType: params.entityType ?? null,
      entityId: params.entityId ?? null,
      details: params.details ? JSON.stringify(params.details) : null,
    });
  } catch (err) {
    console.error("Audit log failed:", err);
  }
}
