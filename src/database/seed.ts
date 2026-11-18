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

// ----------------------------------------------------------
  // 6. Sample 100-level courses (First Semester core)
  // ----------------------------------------------------------
  const level100 = "level_100";
  const sampleCourses = [
    { id: "crs_gst101", code: "GST101", title: "Communication in English", creditUnits: 2 },
    { id: "crs_gst102", code: "GST102", title: "Philosophy, Logic and Human Existence", creditUnits: 2 },
    { id: "crs_gst103", code: "D/GST103", title: "DELSU Culture and Ethics", creditUnits: 2 },
    { id: "crs_chm101", code: "CHM101", title: "General Chemistry I (General and Physical Chemistry)", creditUnits: 2 },
    { id: "crs_chm102", code: "CHM102", title: "General Chemistry Practical I", creditUnits: 1 },
    { id: "crs_bio101", code: "BIO101", title: "General Biology I (Introduction to Animal and Plant Biology I)", creditUnits: 2 },
    { id: "crs_bio102", code: "BIO102", title: "General Biology Practical I", creditUnits: 1 },
    { id: "crs_phy101", code: "PHY101", title: "General Physics I (Mechanics)", creditUnits: 2 },
    { id: "crs_phy103", code: "PHY103", title: "General Practical Physical I", creditUnits: 1 },
    { id: "crs_mth101", code: "MTH101", title: "Elementary Mathematics I (Algebra and Trigonometry)", creditUnits: 2 },
    { id: "crs_mth102", code: "MTH102", title: "Elementary Mathematics II (Calculus)", creditUnits: 2 },
  ];

  for (const c of sampleCourses) {
    await db
      .insert(schema.courses)
      .values({
        ...c,
        facultyId: facultyScienceId,
        levelId: level100,
        isActive: true,
      })
      .onConflictDoNothing();
  }
  console.log(`✓ Sample courses: ${sampleCourses.length} first-semester cores`);

  // Sample topic + questions for BIO101 (placeholder until PDF content)
  const topicId = "top_bio101_cell";
  await db
    .insert(schema.topics)
    .values({
      id: topicId,
      courseId: "crs_bio101",
      title: "Introduction to the Cell",
      slug: "introduction-to-the-cell",
      order: 1,
      description: "Basic structure and function of the cell",
      status: "PUBLISHED",
      estimatedMinutes: 20,
    })
    .onConflictDoNothing();

  await db
    .insert(schema.learningMaterials)
    .values({
      id: "mat_bio101_cell",
      topicId,
      title: "Lecture summary: The Cell",
      content: `THE CELL

Definition
The cell is the basic structural and functional unit of life. All living organisms are composed of cells.

Cell Theory
1. All living things are made up of cells.
2. The cell is the basic unit of life.
3. All cells arise from pre-existing cells.

Types of Cells
- Prokaryotic cells: lack a true nucleus (e.g. bacteria)
- Eukaryotic cells: have a true nucleus (e.g. plant and animal cells)

Main Parts of a Typical Animal Cell
- Cell membrane: controls entry and exit of substances
- Cytoplasm: site of many metabolic reactions
- Nucleus: contains genetic material (DNA)
- Mitochondria: powerhouse of the cell (ATP production)
- Ribosomes: protein synthesis

Key Exam Points
- Distinguish prokaryote vs eukaryote
- Functions of major organelles
- Cell membrane is selectively permeable`,
      contentFormat: "markdown",
      status: "PUBLISHED",
      version: 1,
      publishedAt: new Date(),
    })
    .onConflictDoNothing();

  // Sample MCQs
  const sampleQs = [
    {
      id: "q_bio_1",
      text: "Which organelle is known as the powerhouse of the cell?",
      explanation: "Mitochondria produce ATP through cellular respiration.",
      options: [
        { id: "o1a", text: "Nucleus", correct: false },
        { id: "o1b", text: "Mitochondrion", correct: true },
        { id: "o1c", text: "Ribosome", correct: false },
        { id: "o1d", text: "Golgi apparatus", correct: false },
      ],
    },
    {
      id: "q_bio_2",
      text: "Prokaryotic cells are characterised by the absence of:",
      explanation: "Prokaryotes lack a membrane-bound nucleus.",
      options: [
        { id: "o2a", text: "Cell membrane", correct: false },
        { id: "o2b", text: "Cytoplasm", correct: false },
        { id: "o2c", text: "True nucleus", correct: true },
        { id: "o2d", text: "Ribosomes", correct: false },
      ],
    },
    {
      id: "q_bio_3",
      text: "The cell membrane is described as selectively permeable because it:",
      explanation: "It allows some substances to pass while restricting others.",
      options: [
        { id: "o3a", text: "Allows all substances to pass freely", correct: false },
        { id: "o3b", text: "Allows only water to pass", correct: false },
        { id: "o3c", text: "Controls which substances enter and leave the cell", correct: true },
        { id: "o3d", text: "Is completely impermeable", correct: false },
      ],
    },
  ];

  for (const q of sampleQs) {
    await db
      .insert(schema.questions)
      .values({
        id: q.id,
        courseId: "crs_bio101",
        topicId,
        questionText: q.text,
        explanation: q.explanation,
        difficulty: "EASY",
        source: "ADMIN_CREATED",
        status: "PUBLISHED",
      })
      .onConflictDoNothing();

    for (let i = 0; i < q.options.length; i++) {
      const opt = q.options[i];
      await db
        .insert(schema.questionOptions)
        .values({
          id: opt.id,
          questionId: q.id,
          optionText: opt.text,
          isCorrect: opt.correct,
          order: i,
        })
        .onConflictDoNothing();
    }
  }
  console.log("✓ Sample BIO101 topic + 3 practice questions");

  console.log("\nSeed complete.");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
