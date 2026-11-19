package tech.corelink.pacify.data

/** Lecture material text, copied verbatim from the web app seed (src/database/content-seed.ts, upsertMaterial calls). The web app renders it as pre-wrapped text; Android does the same. */
object LectureContent {
    fun bodyFor(topicId: String): String? = when (topicId) {
        "top_bio101_cell" -> """
THE CELL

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
• Compare animal and plant cells.
"""
        "top_bio101_evolution" -> """
INTRODUCTION TO EVOLUTION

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
• Explain why relatedness of life is central to evolutionary thinking.
"""
        "top_chm101_gases" -> """
PROPERTIES OF GASES AND GAS LAWS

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
• Recall that the ideal gas law combines Boyle, Charles and Avogadro.
"""
        "top_phy101_force" -> """
FORCE AND MOTION (PHY 101)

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
• Use F = ma and free-body diagrams in simple problems.
"""
        "top_mth101_sets" -> """
SETS AND SET OPERATIONS (MTH 101)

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
• Interpret simple Venn diagram regions.
"""
        "top_mth101_algebra" -> """
BASIC ALGEBRA AND LINEAR INEQUALITIES (MTH 101)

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
• Express solution sets in interval or set-builder notation.
"""
        else -> null
    }
}
