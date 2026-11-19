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
  difficulty?: "EASY" | "MEDIUM" | "HARD";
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
      difficulty: (q.difficulty ?? "MEDIUM") as "EASY" | "MEDIUM" | "HARD",
      source: "ADMIN_CREATED" as const,
      status: "PUBLISHED" as const,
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

// ============================================================
  // PHY101 – Force and Motion (from Drive: Rx Divine Akpotu notes)
  // ============================================================
  await upsertTopic({
    id: "top_phy101_force",
    courseId: "crs_phy101",
    title: "Force and Motion",
    slug: "force-and-motion",
    order: 1,
    description: "Force, contact forces, Newton's laws, mass and weight",
    estimatedMinutes: 30,
  });

  await upsertMaterial({
    id: "mat_phy101_force",
    topicId: "top_phy101_force",
    title: "Lecture summary: Force and Motion",
    content: `FORCE AND MOTION (PHY 101)

Definition of Force
Force is a push or a pull acting on a body as a result of its interaction with another body. The word force comes from the Latin fortis, meaning strong. The result of interaction between bodies may be deformation (change in size or shape) or acceleration (change in magnitude or direction of velocity).

Types of Force
1. Contact forces – involve direct physical contact between interacting bodies.
   Examples (TENF):
   • Tension – along a rope or string; pulls equally at opposite ends
   • Elastic force – proportional to extension or compression of a spring (Hooke-type behaviour)
   • Normal force – acts perpendicular to the surface of contact
   • Frictional force – acts parallel to the surface, opposing sliding

2. Action-at-a-distance forces (field forces) – no direct physical contact.
   Examples: gravitational, magnetic, electric forces. Nuclear and weak forces also act without ordinary contact.

Description of a Force
A complete description of a force includes its magnitude and its direction (line of action). Forces are vector quantities. The resultant of two or more forces is the single force that would produce the same effect.

Newton's Laws of Motion

First Law (Inertia)
A body remains at rest or in uniform motion in a straight line unless acted upon by a net external force. Every body possesses inertia — the tendency to resist change in its state of motion. Frames of reference in which this law holds are called inertial frames (non-accelerated frames).

Second Law
The acceleration of a body is proportional to the resultant force acting on it and inversely proportional to its mass:
  F = ma
  (or more generally, net force equals rate of change of momentum)

The expression ∫F dt is the impulse of the force. Newton's second law is the fundamental dynamical law used in applications such as the Atwood machine, air-track glider and inclined plane. Free-body diagrams are used to show all external forces and find tension and acceleration.

Third Law
For every action there is an equal and opposite reaction. Forces always occur in pairs.

Mass and Weight
• Mass – intrinsic property of a body; quantitative measure of inertia; scalar; does not change with location.
• Weight – gravitational force on a body (W = mg); vector; depends on local g.

Acceleration due to gravity g is about 9.78–9.82 m/s² on Earth. It varies slightly because the Earth is not a perfect sphere and because of rotation and orbital motion.

Key Examination Points
• Define force and distinguish contact vs action-at-a-distance forces.
• State and apply Newton's three laws.
• Distinguish mass and weight clearly.
• Use F = ma and free-body diagrams in simple problems.`,
  });

  await upsertQuestion({
    id: "q_phy101_f1",
    courseId: "crs_phy101",
    topicId: "top_phy101_force",
    questionText: "Force can be defined as:",
    explanation: "Force is a push or pull on a body due to interaction with another body.",
    difficulty: "EASY",
    options: [
      { id: "q_phy101_f1a", text: "A push or pull acting on a body due to interaction with another body", correct: true },
      { id: "q_phy101_f1b", text: "Only the weight of a body", correct: false },
      { id: "q_phy101_f1c", text: "Energy stored in a spring", correct: false },
      { id: "q_phy101_f1d", text: "The speed of a moving object", correct: false },
    ],
  });

  await upsertQuestion({
    id: "q_phy101_f2",
    courseId: "crs_phy101",
    topicId: "top_phy101_force",
    questionText: "Which of the following is a contact force?",
    explanation: "Friction requires surfaces in contact. Gravity and magnetism act at a distance.",
    difficulty: "EASY",
    options: [
      { id: "q_phy101_f2a", text: "Gravitational force", correct: false },
      { id: "q_phy101_f2b", text: "Magnetic force", correct: false },
      { id: "q_phy101_f2c", text: "Frictional force", correct: true },
      { id: "q_phy101_f2d", text: "Electric force between distant charges", correct: false },
    ],
  });

  await upsertQuestion({
    id: "q_phy101_f3",
    courseId: "crs_phy101",
    topicId: "top_phy101_force",
    questionText: "Newton's second law of motion is commonly written as:",
    explanation: "Net force equals mass times acceleration: F = ma.",
    difficulty: "EASY",
    options: [
      { id: "q_phy101_f3a", text: "F = mv", correct: false },
      { id: "q_phy101_f3b", text: "F = ma", correct: true },
      { id: "q_phy101_f3c", text: "F = mgh", correct: false },
      { id: "q_phy101_f3d", text: "F = ½mv²", correct: false },
    ],
  });

  await upsertQuestion({
    id: "q_phy101_f4",
    courseId: "crs_phy101",
    topicId: "top_phy101_force",
    questionText: "Mass differs from weight because mass is:",
    explanation: "Mass is an intrinsic scalar measure of inertia and does not depend on location; weight is the gravitational force and varies with g.",
    difficulty: "MEDIUM",
    options: [
      { id: "q_phy101_f4a", text: "A vector that changes with location", correct: false },
      { id: "q_phy101_f4b", text: "An intrinsic scalar measure of inertia", correct: true },
      { id: "q_phy101_f4c", text: "Always equal to mg on the Moon", correct: false },
      { id: "q_phy101_f4d", text: "Measured only in newtons", correct: false },
    ],
  });

  await upsertQuestion({
    id: "q_phy101_f5",
    courseId: "crs_phy101",
    topicId: "top_phy101_force",
    questionText: "Newton's third law states that:",
    explanation: "For every action there is an equal and opposite reaction.",
    difficulty: "EASY",
    options: [
      { id: "q_phy101_f5a", text: "Force is proportional to velocity", correct: false },
      { id: "q_phy101_f5b", text: "For every action there is an equal and opposite reaction", correct: true },
      { id: "q_phy101_f5c", text: "Bodies remain at rest forever", correct: false },
      { id: "q_phy101_f5d", text: "Energy is always conserved in collisions only", correct: false },
    ],
  });

  // ============================================================
  // MTH101 – Sets and Basic Algebra (Elementary Mathematics I)
  // ============================================================
  await upsertTopic({
    id: "top_mth101_sets",
    courseId: "crs_mth101",
    title: "Sets and Set Operations",
    slug: "sets-and-set-operations",
    order: 1,
    description: "Definition of sets, types, and operations",
    estimatedMinutes: 30,
  });

  await upsertMaterial({
    id: "mat_mth101_sets",
    topicId: "top_mth101_sets",
    title: "Lecture summary: Sets",
    content: `SETS AND SET OPERATIONS (MTH 101)

Definition
A set is a well-defined collection of distinct objects. The objects are called elements or members of the set.

Notation
• Sets are often denoted by capital letters: A, B, C, …
• Elements are listed in curly braces: A = {1, 2, 3}
• x ∈ A means x is an element of A
• x ∉ A means x is not an element of A

Ways of Describing a Set
1. Roster (listing) method: A = {2, 4, 6, 8}
2. Set-builder method: A = {x | x is an even integer, 2 ≤ x ≤ 8}

Types of Sets
• Empty (null) set ∅ — contains no elements
• Finite set — countable number of elements
• Infinite set — unlimited number of elements
• Singleton — exactly one element
• Universal set U — the reference set containing all elements under discussion
• Subset — A ⊆ B if every element of A is also in B
• Proper subset — A ⊂ B if A ⊆ B and A ≠ B
• Equal sets — same elements
• Disjoint sets — no elements in common

Set Operations
• Union: A ∪ B = {x | x ∈ A or x ∈ B}
• Intersection: A ∩ B = {x | x ∈ A and x ∈ B}
• Difference: A − B = {x | x ∈ A and x ∉ B}
• Complement: A′ (or Aᶜ) = {x ∈ U | x ∉ A}

Useful Laws
• Idempotent: A ∪ A = A, A ∩ A = A
• Commutative: A ∪ B = B ∪ A, A ∩ B = B ∩ A
• Associative: (A ∪ B) ∪ C = A ∪ (B ∪ C)
• Distributive: A ∪ (B ∩ C) = (A ∪ B) ∩ (A ∪ C)
• De Morgan: (A ∪ B)′ = A′ ∩ B′, (A ∩ B)′ = A′ ∪ B′

Venn diagrams are used to represent relationships between sets visually.

Key Examination Points
• Use roster and set-builder notation correctly.
• Compute union, intersection, difference and complement.
• Apply De Morgan's laws.
• Interpret simple Venn diagram regions.`,
  });

  await upsertQuestion({
    id: "q_mth101_s1",
    courseId: "crs_mth101",
    topicId: "top_mth101_sets",
    questionText: "If A = {1, 2, 3} and B = {2, 3, 4}, then A ∩ B is:",
    explanation: "Intersection contains elements common to both sets: 2 and 3.",
    difficulty: "EASY",
    options: [
      { id: "q_mth101_s1a", text: "{1, 2, 3, 4}", correct: false },
      { id: "q_mth101_s1b", text: "{2, 3}", correct: true },
      { id: "q_mth101_s1c", text: "{1, 4}", correct: false },
      { id: "q_mth101_s1d", text: "{1, 2, 3}", correct: false },
    ],
  });

  await upsertQuestion({
    id: "q_mth101_s2",
    courseId: "crs_mth101",
    topicId: "top_mth101_sets",
    questionText: "The empty set is denoted by:",
    explanation: "The empty (null) set is written ∅ or {}.",
    difficulty: "EASY",
    options: [
      { id: "q_mth101_s2a", text: "U", correct: false },
      { id: "q_mth101_s2b", text: "∅", correct: true },
      { id: "q_mth101_s2c", text: "∈", correct: false },
      { id: "q_mth101_s2d", text: "⊆", correct: false },
    ],
  });

  await upsertQuestion({
    id: "q_mth101_s3",
    courseId: "crs_mth101",
    topicId: "top_mth101_sets",
    questionText: "De Morgan's law states that (A ∪ B)′ equals:",
    explanation: "The complement of a union is the intersection of the complements: (A ∪ B)′ = A′ ∩ B′.",
    difficulty: "MEDIUM",
    options: [
      { id: "q_mth101_s3a", text: "A′ ∪ B′", correct: false },
      { id: "q_mth101_s3b", text: "A′ ∩ B′", correct: true },
      { id: "q_mth101_s3c", text: "A ∩ B", correct: false },
      { id: "q_mth101_s3d", text: "A ∪ B", correct: false },
    ],
  });

  // MTH101 – Algebra and inequalities intro
  await upsertTopic({
    id: "top_mth101_algebra",
    courseId: "crs_mth101",
    title: "Basic Algebra and Linear Inequalities",
    slug: "basic-algebra-and-linear-inequalities",
    order: 2,
    description: "Algebraic expressions, factorisation, linear inequalities",
    estimatedMinutes: 30,
  });

  await upsertMaterial({
    id: "mat_mth101_algebra",
    topicId: "top_mth101_algebra",
    title: "Lecture summary: Basic Algebra",
    content: `BASIC ALGEBRA AND LINEAR INEQUALITIES (MTH 101)

Algebraic Expressions
An algebraic expression is a combination of numbers, variables and operations (e.g. 3x + 2, x² − 5x + 6).

Like Terms
Terms with the same variable factors can be added or subtracted: 3x + 5x = 8x.

Factorisation (common patterns)
• Common factor: ax + ay = a(x + y)
• Difference of squares: a² − b² = (a − b)(a + b)
• Perfect square: a² + 2ab + b² = (a + b)²
• Quadratic trinomial: x² + (p+q)x + pq = (x + p)(x + q)

Linear Equations in One Variable
Form: ax + b = 0  ⇒  x = −b/a (a ≠ 0)

Linear Inequalities
Replace = with <, >, ≤ or ≥.
Rules:
• Adding/subtracting the same number from both sides preserves the inequality.
• Multiplying or dividing both sides by a positive number preserves the inequality.
• Multiplying or dividing both sides by a negative number reverses the inequality sign.

Example: −2x > 6  ⇒  divide by −2  ⇒  x < −3

Solution sets of inequalities on the real line can be written in interval notation, e.g. x < −3 is (−∞, −3).

Key Examination Points
• Factorise simple quadratics and differences of squares.
• Solve linear equations and inequalities carefully (especially sign reversal).
• Express solution sets in interval or set-builder notation.`,
  });

  await upsertQuestion({
    id: "q_mth101_a1",
    courseId: "crs_mth101",
    topicId: "top_mth101_algebra",
    questionText: "Factorise x² − 9:",
    explanation: "Difference of squares: x² − 9 = x² − 3² = (x − 3)(x + 3).",
    difficulty: "EASY",
    options: [
      { id: "q_mth101_a1a", text: "(x − 9)(x + 1)", correct: false },
      { id: "q_mth101_a1b", text: "(x − 3)(x + 3)", correct: true },
      { id: "q_mth101_a1c", text: "(x − 3)²", correct: false },
      { id: "q_mth101_a1d", text: "x(x − 9)", correct: false },
    ],
  });

  await upsertQuestion({
    id: "q_mth101_a2",
    courseId: "crs_mth101",
    topicId: "top_mth101_algebra",
    questionText: "When both sides of an inequality are multiplied by a negative number, the inequality sign:",
    explanation: "Multiplying or dividing an inequality by a negative number reverses the inequality sign.",
    difficulty: "MEDIUM",
    options: [
      { id: "q_mth101_a2a", text: "Stays the same", correct: false },
      { id: "q_mth101_a2b", text: "Is reversed", correct: true },
      { id: "q_mth101_a2c", text: "Becomes an equality", correct: false },
      { id: "q_mth101_a2d", text: "Is removed", correct: false },
    ],
  });

  await upsertQuestion({
    id: "q_mth101_a3",
    courseId: "crs_mth101",
    topicId: "top_mth101_algebra",
    questionText: "Solve 2x + 4 = 10:",
    explanation: "2x + 4 = 10 ⇒ 2x = 6 ⇒ x = 3.",
    difficulty: "EASY",
    options: [
      { id: "q_mth101_a3a", text: "x = 3", correct: true },
      { id: "q_mth101_a3b", text: "x = 7", correct: false },
      { id: "q_mth101_a3c", text: "x = 2", correct: false },
      { id: "q_mth101_a3d", text: "x = −3", correct: false },
    ],
  });


  // ============================================================
  // Sample timed mock exam (BIO101 + CHM101 questions)
  // ============================================================
  const examQuestionIds = [
    "q_bio101_cell_1",
    "q_bio101_cell_2",
    "q_bio101_cell_3",
    "q_bio101_evo_1",
    "q_bio101_evo_2",
    "q_chm101_gas_1",
    "q_chm101_gas_2",
    "q_chm101_gas_3",
    "q_chm101_gas_4",
  ];

  await db
    .insert(schema.examinations)
    .values({
      id: "exam_100l_science_mock1",
      title: "100 Level Science Mock Examination I",
      courseId: "crs_bio101",
      instructions:
        "This is a timed mock exam. Answer all questions. The exam auto-submits when time expires. Passing score is 50%.",
      durationMinutes: 20,
      totalQuestions: examQuestionIds.length,
      passingScore: 50,
      maxAttempts: 3,
      status: "PUBLISHED",
    })
    .onConflictDoNothing();

  for (let i = 0; i < examQuestionIds.length; i++) {
    await db
      .insert(schema.examinationQuestions)
      .values({
        id: `eq_mock1_${i + 1}`,
        examinationId: "exam_100l_science_mock1",
        questionId: examQuestionIds[i],
        order: i + 1,
      })
      .onConflictDoNothing();
  }
  console.log("✓ Sample mock exam (9 questions, 20 min)");

  console.log("✓ PHY101 topic (Force and Motion) + questions");
  console.log("✓ MTH101 topics (Sets, Algebra) + questions");
}

seedFirstSemesterContent()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
