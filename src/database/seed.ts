/**
 * PACIFY seed script
 * Run with: npm run db:seed
 *
 * Seeds initial academic structure for DELSU 100-level launch.
 * Does NOT invent unverified department lists — only the two target faculties
 * and a minimal set of placeholder departments that admins can expand.
 */

import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { eq } from "drizzle-orm";
import * as schema from "./schema";
import { createId } from "../lib/utils/id";

const url = process.env.TURSO_DATABASE_URL || "file:local.db";
const authToken = process.env.TURSO_AUTH_TOKEN;

const client = createClient({ url, authToken });
const db = drizzle(client, { schema });

async function seed() {
  console.log("Seeding PACIFY academic structure...\n");

  // ----------------------------------------------------------
  // 1. Academic Level (100 only for initial launch)
  // ----------------------------------------------------------
  const level100Id = "level_100";
  await db
    .insert(schema.academicLevels)
    .values({
      id: level100Id,
      name: "100 Level",
      code: "100",
      order: 1,
      isActive: true,
    })
    .onConflictDoNothing();
  console.log("✓ Academic level: 100 Level");

  // ----------------------------------------------------------
  // 2. Faculties
  // ----------------------------------------------------------
  const facultyScienceId = "fac_science";
  const facultyBMSId = "fac_bms";

  await db
    .insert(schema.faculties)
    .values([
      {
        id: facultyScienceId,
        name: "Faculty of Science",
        code: "SCI",
        description: "Faculty of Science, Delta State University",
        isActive: true,
      },
      {
        id: facultyBMSId,
        name: "Faculty of Basic Medical Sciences",
        code: "BMS",
        description: "Faculty of Basic Medical Sciences, Delta State University",
        isActive: true,
      },
    ])
    .onConflictDoNothing();
  console.log("✓ Faculties: Science, Basic Medical Sciences");

  // ----------------------------------------------------------
  // 3. Departments (minimal starter set — expandable by admins)
  //    These are common DELSU departments; admins should verify
  //    and expand via the admin UI before treating as official.
  // ----------------------------------------------------------
  const departments = [
    // Science
    { id: "dept_csc", facultyId: facultyScienceId, name: "Computer Science", code: "CSC" },
    { id: "dept_mth", facultyId: facultyScienceId, name: "Mathematics", code: "MTH" },
    { id: "dept_phy", facultyId: facultyScienceId, name: "Physics", code: "PHY" },
    { id: "dept_chm", facultyId: facultyScienceId, name: "Chemistry", code: "CHM" },
    { id: "dept_bio", facultyId: facultyScienceId, name: "Biology", code: "BIO" },
    { id: "dept_mcb", facultyId: facultyScienceId, name: "Microbiology", code: "MCB" },
    // Basic Medical Sciences
    { id: "dept_ana", facultyId: facultyBMSId, name: "Anatomy", code: "ANA" },
    { id: "dept_phs", facultyId: facultyBMSId, name: "Physiology", code: "PHS" },
    { id: "dept_bch", facultyId: facultyBMSId, name: "Biochemistry", code: "BCH" },
  ];

  for (const d of departments) {
    await db
      .insert(schema.departments)
      .values({
        ...d,
        description: null,
        isActive: true,
      })
      .onConflictDoNothing();
  }
  console.log(`✓ Departments: ${departments.length} starter departments`);

  // ----------------------------------------------------------
  // 4. Academic Session + Semester
  // ----------------------------------------------------------
  const sessionId = "session_2025_2026";
  await db
    .insert(schema.academicSessions)
    .values({
      id: sessionId,
      name: "2025/2026",
      isActive: true,
    })
    .onConflictDoNothing();

  const semesterId = "sem_2025_2026_1";
  await db
    .insert(schema.semesters)
    .values({
      id: semesterId,
      sessionId,
      name: "First Semester",
      code: "1",
      isActive: true,
      priceNaira: 6000,
    })
    .onConflictDoNothing();
  console.log("✓ Session 2025/2026 + First Semester (₦6,000)");

  // ----------------------------------------------------------
  // 5. Optional: promote SUPER_ADMIN from env
  // ----------------------------------------------------------
  const superAdminId = process.env.SUPER_ADMIN_CLERK_ID;
  if (superAdminId) {
    const existing = await db.query.users.findFirst({
      where: eq(schema.users.id, superAdminId),
    });
    if (existing) {
      await db
        .update(schema.users)
        .set({ role: "SUPER_ADMIN", updatedAt: new Date() })
        .where(eq(schema.users.id, superAdminId));
      console.log(`✓ Promoted existing user ${superAdminId} to SUPER_ADMIN`);
    } else {
      console.log(
        `ℹ SUPER_ADMIN_CLERK_ID set but user not yet registered. They will be promoted on first login if you add logic, or update manually.`
      );
    }
  }

  console.log("\nSeed complete.");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
