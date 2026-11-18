/**
 * Hardcoded academic content for PACIFY 100 Level – First Semester
 * Source: DELSU course structure + Drive materials (Casio summaries, lecture notes)
 * 101 = First Semester | 111 = Second Semester
 * GST excluded per product decision
 */

import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

const url = process.env.TURSO_DATABASE_URL || "file:local.db";
const authToken = process.env.TURSO_AUTH_TOKEN;
const client = createClient({ url, authToken });
const db = drizzle(client, { schema });

async function upsertCourse(c: {
  id: string;
  code: string;
  title: string;
  creditUnits: number;
  description?: string;
  facultyId: string;
  levelId: string;
}) {
  await db
    .insert(schema.courses)
    .values({
      id: c.id,
      code: c.code,
      title: c.title,
      creditUnits: c.creditUnits,
      description: c.description ?? null,
      facultyId: c.facultyId,
      levelId: c.levelId,
      isActive: true,
    })
    .onConflictDoNothing();
}

async function upsertTopic(t: {
  id: string;
  courseId: string;
  title: string;
  slug: string;
  order: number;
  description?: string;
  estimatedMinutes?: number;
}) {
  await db
    .insert(schema.topics)
    .values({
      id: t.id,
      courseId: t.courseId,
      title: t.title,
      slug: t.slug,
      order: t.order,
      description: t.description ?? null,
      estimatedMinutes: t.estimatedMinutes ?? 20,
      status: "PUBLISHED",
    })
    .onConflictDoNothing();
}

async function upsertMaterial(m: {
  id: string;
  topicId: string;
  title: string;
  content: string;
}) {
  await db
    .insert(schema.learningMaterials)
    .values({
      id: m.id,
      topicId: m.topicId,
      title: m.title,
      content: m.content,
      contentFormat: "markdown",
      status: "PUBLISHED",
      version: 1,
      publishedAt: new Date(),
    })
    .onConflictDoNothing();
}

async function upsertQuestion(q: {
  id: string;
  courseId: string;
  topicId: string;
  questionText: string;
  explanation: string;
  difficulty?: string;
  options: { id: string; text: string; correct: boolean }[];
}) {
  await db
    .insert(schema.questions)
    .values({
      id: q.id,
      courseId: q.courseId,
      topicId: q.topicId,
      questionText: q.questionText,
      explanation: q.explanation,
      difficulty: q.difficulty ?? "MEDIUM",
      source: "ADMIN_CREATED",
      status: "PUBLISHED",
    })
    .onConflictDoNothing();

  for (let i = 0; i < q.options.length; i++) {
    const o = q.options[i];
    await db
      .insert(schema.questionOptions)
      .values({
        id: o.id,
        questionId: q.id,
        optionText: o.text,
        isCorrect: o.correct,
        order: i,
      })
      .onConflictDoNothing();
  }
}

export async function seedFirstSemesterContent() {
  const facultyScienceId = "fac_science";
  const level100 = "level_100";

  // Ensure faculty + level exist
  await db
    .insert(schema.faculties)
    .values({
      id: facultyScienceId,
      name: "Faculty of Science",
      code: "SCI",
      isActive: true,
    })
    .onConflictDoNothing();

  await db
    .insert(schema.academicLevels)
    .values({
      id: level100,
      name: "100 Level",
      code: "100",
      order: 1,
      isActive: true,
    })
    .onConflictDoNothing();

  // -------- First Semester courses (no GST) --------
  const courses = [
    { id: "crs_chm101", code: "CHM101", title: "General Chemistry I (General and Physical Chemistry)", creditUnits: 2 },
    { id: "crs_chm102", code: "CHM102", title: "General Chemistry Practical I", creditUnits: 1 },
    { id: "crs_bio101", code: "BIO101", title: "General Biology I (Introduction to Animal and Plant Biology I)", creditUnits: 2 },
    { id: "crs_bio102", code: "BIO102", title: "General Biology Practical I", creditUnits: 1 },
    { id: "crs_phy101", code: "PHY101", title: "General Physics I (Mechanics)", creditUnits: 2 },
    { id: "crs_phy103", code: "PHY103", title: "General Practical Physical I", creditUnits: 1 },
    { id: "crs_mth101", code: "MTH101", title: "Elementary Mathematics I (Algebra and Trigonometry)", creditUnits: 2 },
    { id: "crs_mth102", code: "MTH102", title: "Elementary Mathematics II (Calculus)", creditUnits: 2 },
  ];

  for (const c of courses) {
    await upsertCourse({ ...c, facultyId: facultyScienceId, levelId: level100 });
  }
  console.log(`✓ Courses: ${courses.length} first-semester science cores`);

  // ============================================================
  // BIO101 – The Cell
  // ============================================================
  await upsertTopic({
    id: "top_bio101_cell",
    courseId: "crs_bio101",
    title: "Introduction to the Cell",
    slug: "introduction-to-the-cell",
    order: 1,
    description: "Basic structural and functional unit of life",
    estimatedMinutes: 25,
  });

  await upsertMaterial({
    id: "mat_bio101_cell",
    topicId: "top_bio101_cell",
    title: "Lecture summary: The Cell",
    content: `THE CELL

Definition
The cell is the basic structural and functional unit of life. All living organisms are composed of one or more cells.

Cell Theory
1. All living things are made up of cells.
2. The cell is the basic unit of structure and function in living organisms.
3. All cells arise from pre-existing cells.

Types of Cells
• Prokaryotic cells – lack a true membrane-bound nucleus (e.g. bacteria, cyanobacteria).
• Eukaryotic cells – possess a true nucleus enclosed by a nuclear membrane (e.g. plant cells, animal cells, fungi, protists).

Main Parts of a Typical Animal Cell
• Cell membrane (plasma membrane) – selectively permeable barrier; controls entry and exit of substances.
• Cytoplasm – jelly-like medium; site of many metabolic reactions.
• Nucleus – contains genetic material (DNA); controls cell activities.
• Mitochondria – powerhouse of the cell; site of ATP production via cellular respiration.
• Ribosomes – sites of protein synthesis.
• Endoplasmic reticulum – transport and processing of proteins and lipids.
• Golgi apparatus – packaging and secretion of materials.
• Lysosomes – contain digestive enzymes.

Plant Cell Additions
• Cell wall – rigid outer covering (mainly cellulose).
• Chloroplasts – site of photosynthesis; contain chlorophyll.
• Large central vacuole – storage and support.

Key Examination Points
• Distinguish prokaryote vs eukaryote with examples.
• State functions of major organelles.
• Explain selective permeability of the cell membrane.
• Compare animal and plant cells.`,
  });

  await upsertQuestion({
    id: "q_bio101_cell_1",
    courseId: "crs_bio101",
    topicId: "top_bio101_cell",
    questionText: "Which organelle is known as the powerhouse of the cell?",
    explanation: "Mitochondria produce ATP through cellular respiration and are therefore called the powerhouse of the cell.",
    difficulty: "EASY",
    options: [
      { id: "q_bio101_cell_1a", text: "Nucleus", correct: false },
      { id: "q_bio101_cell_1b", text: "Mitochondrion", correct: true },
      { id: "q_bio101_cell_1c", text: "Ribosome", correct: false },
      { id: "q_bio101_cell_1d", text: "Golgi apparatus", correct: false },
    ],
  });

  await upsertQuestion({
    id: "q_bio101_cell_2",
    courseId: "crs_bio101",
    topicId: "top_bio101_cell",
    questionText: "Prokaryotic cells are characterised by the absence of:",
    explanation: "Prokaryotes lack a membrane-bound (true) nucleus. They still have a cell membrane, cytoplasm and ribosomes.",
    difficulty: "EASY",
    options: [
      { id: "q_bio101_cell_2a", text: "Cell membrane", correct: false },
      { id: "q_bio101_cell_2b", text: "Cytoplasm", correct: false },
      { id: "q_bio101_cell_2c", text: "True nucleus", correct: true },
      { id: "q_bio101_cell_2d", text: "Ribosomes", correct: false },
    ],
  });

  await upsertQuestion({
    id: "q_bio101_cell_3",
    courseId: "crs_bio101",
    topicId: "top_bio101_cell",
    questionText: "The cell membrane is described as selectively permeable because it:",
    explanation: "Selective permeability means the membrane allows some substances to pass while restricting others.",
    difficulty: "MEDIUM",
    options: [
      { id: "q_bio101_cell_3a", text: "Allows all substances to pass freely", correct: false },
      { id: "q_bio101_cell_3b", text: "Allows only water to pass", correct: false },
      { id: "q_bio101_cell_3c", text: "Controls which substances enter and leave the cell", correct: true },
      { id: "q_bio101_cell_3d", text: "Is completely impermeable", correct: false },
    ],
  });

  // ============================================================
  // BIO101 – Introduction to Evolution (from Drive lecture PDF)
  // ============================================================
  await upsertTopic({
    id: "top_bio101_evolution",
    courseId: "crs_bio101",
    title: "Introduction to Evolution",
    slug: "introduction-to-evolution",
    order: 2,
    description: "Natural selection and the diversity of life",
    estimatedMinutes: 30,
  });

  await upsertMaterial({
    id: "mat_bio101_evolution",
    topicId: "top_bio101_evolution",
    title: "Lecture summary: Introduction to Evolution",
    content: `INTRODUCTION TO EVOLUTION

Definition
Evolution is the process by which nature selects, from the genetic diversity of a population, those traits that make an individual more likely to survive and reproduce in a continuously changing environment. Over many years and generations, the full diversity of life on earth is expressed.

Importance
Evolution is one of the most fundamental organising principles of the biological sciences and the single most dominant theme in biology today. It stresses the relatedness of all life rather than its differences, and provides a unifying framework for understanding biology.

Observable Change
• Populations may change in appearance and genetic structure over time.
• Example: bacterial pathogens becoming resistant to antibiotics over the past 60 years.
• Unrelated species may adapt in similar ways under the same environmental conditions (convergent patterns).

Charles Darwin and Natural Selection
The theory of evolution by natural selection was developed by Charles Darwin in the mid-1800s after years of travel, observation and study (including the voyage of the Beagle).

Key ideas:
• Variation exists within species.
• More offspring are produced than can survive.
• Individuals with advantageous traits are more likely to survive and reproduce (natural selection).
• Over generations, advantageous traits become more common in the population.

Selective Breeding (Artificial Selection)
Humans have produced hundreds of dog breeds and many crop varieties by selecting desired traits. If humans can produce large changes in hundreds of years, nature can produce greater change over millions of years.

Age of the Earth (Historical Context)
Before modern geology, the earth was widely believed to be only a few thousand years old (e.g. Ussher’s calculation of 4004 BC). Later scientists such as Buffon estimated much greater ages. Deep time is essential for evolutionary change.

Key Examination Points
• Define evolution and natural selection.
• Distinguish artificial selection from natural selection.
• Give examples of observable evolutionary change (e.g. antibiotic resistance).
• Explain why relatedness of life is central to evolutionary thinking.`,
  });

  await upsertQuestion({
    id: "q_bio101_evo_1",
    courseId: "crs_bio101",
    topicId: "top_bio101_evolution",
    questionText: "Natural selection is best described as:",
    explanation: "Natural selection is the differential survival and reproduction of individuals with advantageous traits in a given environment.",
    difficulty: "MEDIUM",
    options: [
      { id: "q_bio101_evo_1a", text: "Random survival of all individuals in a population", correct: false },
      { id: "q_bio101_evo_1b", text: "Preferential survival and reproduction of individuals with advantageous traits", correct: true },
      { id: "q_bio101_evo_1c", text: "Deliberate breeding of organisms by humans", correct: false },
      { id: "q_bio101_evo_1d", text: "Sudden creation of new major animal groups", correct: false },
    ],
  });

  await upsertQuestion({
    id: "q_bio101_evo_2",
    courseId: "crs_bio101",
    topicId: "top_bio101_evolution",
    questionText: "Antibiotic resistance in bacteria is an example of:",
    explanation: "Populations of bacteria have changed genetically under the selective pressure of antibiotics — a clear example of evolution in action.",
    difficulty: "EASY",
    options: [
      { id: "q_bio101_evo_2a", text: "Artificial selection only", correct: false },
      { id: "q_bio101_evo_2b", text: "Evolutionary change in a population", correct: true },
      { id: "q_bio101_evo_2c", text: "A process that does not involve genetics", correct: false },
      { id: "q_bio101_evo_2d", text: "The origin of a new plant phylum", correct: false },
    ],
  });

  // ============================================================
  // CHM101 – Properties of Gases & Gas Laws (from Casio/CHM101 Summary)
  // ============================================================
  await upsertTopic({
    id: "top_chm101_gases",
    courseId: "crs_chm101",
    title: "Properties of Gases and Gas Laws",
    slug: "properties-of-gases-and-gas-laws",
    order: 1,
    description: "Boyle, Charles, Avogadro and the Ideal Gas Law",
    estimatedMinutes: 35,
  });

  await upsertMaterial({
    id: "mat_chm101_gases",
    topicId: "top_chm101_gases",
    title: "Lecture summary: Gas Laws",
    content: `PROPERTIES OF GASES AND GAS LAWS

Matter in the gaseous state has different characteristics from the solid and liquid states. Gas laws predict how gases behave under different temperature and pressure conditions. The laws describe behaviour; they do not fully explain why gases behave that way.

BOYLE'S LAW
Boyle's law relates pressure and volume when temperature and amount of gas (moles) are held constant.

Statement: The pressure of a fixed amount of gas is inversely proportional to its volume at constant temperature.

Mathematical form:
  P ∝ 1/V    or    PV = k    or    P₁V₁ = P₂V₂

Where:
• P₁, V₁ = initial pressure and volume
• P₂, V₂ = final pressure and volume
• k = constant

In words: as pressure increases, volume decreases (and vice versa) at constant temperature and number of moles.

CHARLES' LAW
Charles' law relates volume and temperature when pressure and amount of gas are held constant.

Statement: The volume of a fixed amount of gas is directly proportional to its absolute temperature (Kelvin) at constant pressure.

Mathematical form:
  V ∝ T    or    V/T = k    or    V₁/T₁ = V₂/T₂

Important: Temperature must be in Kelvin (K = °C + 273).

AVOGADRO'S LAW
Avogadro's law relates volume and number of moles when pressure and temperature are constant.

Statement: Equal volumes of gases at the same temperature and pressure contain equal numbers of molecules (moles). Volume is directly proportional to the number of moles.

  V ∝ n

One mole of any substance contains 6.022 × 10²³ particles (Avogadro's number).

THE IDEAL GAS LAW
Combining Boyle, Charles and Avogadro gives the ideal gas equation:

  PV = nRT

Where:
• P = pressure
• V = volume
• n = number of moles
• R = universal gas constant
• T = temperature in Kelvin

Key Examination Points
• State each gas law and the quantities held constant.
• Solve simple P₁V₁ = P₂V₂ and V₁/T₁ = V₂/T₂ problems.
• Always convert Celsius to Kelvin for Charles' law and ideal gas calculations.
• Recall that the ideal gas law combines Boyle, Charles and Avogadro.`,
  });

  await upsertQuestion({
    id: "q_chm101_gas_1",
    courseId: "crs_chm101",
    topicId: "top_chm101_gases",
    questionText: "According to Boyle's law, at constant temperature the pressure of a gas is:",
    explanation: "Boyle's law states that pressure and volume are inversely proportional at constant temperature and amount of gas.",
    difficulty: "EASY",
    options: [
      { id: "q_chm101_gas_1a", text: "Directly proportional to its volume", correct: false },
      { id: "q_chm101_gas_1b", text: "Inversely proportional to its volume", correct: true },
      { id: "q_chm101_gas_1c", text: "Independent of its volume", correct: false },
      { id: "q_chm101_gas_1d", text: "Equal to its volume", correct: false },
    ],
  });

  await upsertQuestion({
    id: "q_chm101_gas_2",
    courseId: "crs_chm101",
    topicId: "top_chm101_gases",
    questionText: "For Charles' law calculations, temperature must be expressed in:",
    explanation: "Charles' law uses absolute temperature. Celsius must be converted to Kelvin (K = °C + 273).",
    difficulty: "EASY",
    options: [
      { id: "q_chm101_gas_2a", text: "Celsius only", correct: false },
      { id: "q_chm101_gas_2b", text: "Fahrenheit", correct: false },
      { id: "q_chm101_gas_2c", text: "Kelvin", correct: true },
      { id: "q_chm101_gas_2d", text: "Any unit is acceptable", correct: false },
    ],
  });

  await upsertQuestion({
    id: "q_chm101_gas_3",
    courseId: "crs_chm101",
    topicId: "top_chm101_gases",
    questionText: "The ideal gas equation PV = nRT is a combination of:",
    explanation: "The ideal gas law combines Boyle's law, Charles' law and Avogadro's law.",
    difficulty: "MEDIUM",
    options: [
      { id: "q_chm101_gas_3a", text: "Boyle's law and Hooke's law only", correct: false },
      { id: "q_chm101_gas_3b", text: "Boyle's, Charles' and Avogadro's laws", correct: true },
      { id: "q_chm101_gas_3c", text: "Newton's laws of motion", correct: false },
      { id: "q_chm101_gas_3d", text: "Dalton's atomic theory only", correct: false },
    ],
  });

  await upsertQuestion({
    id: "q_chm101_gas_4",
    courseId: "crs_chm101",
    topicId: "top_chm101_gases",
    questionText: "Avogadro's number is approximately:",
    explanation: "One mole of any substance contains about 6.022 × 10²³ particles (Avogadro's number).",
    difficulty: "EASY",
    options: [
      { id: "q_chm101_gas_4a", text: "6.022 × 10²³", correct: true },
      { id: "q_chm101_gas_4b", text: "3.00 × 10⁸", correct: false },
      { id: "q_chm101_gas_4c", text: "9.81", correct: false },
      { id: "q_chm101_gas_4d", text: "1.6 × 10⁻¹⁹", correct: false },
    ],
  });

  console.log("✓ BIO101 topics (Cell, Evolution) + questions");
  console.log("✓ CHM101 topic (Gas Laws) + questions");
  console.log("Content seed complete.");
}

seedFirstSemesterContent()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
