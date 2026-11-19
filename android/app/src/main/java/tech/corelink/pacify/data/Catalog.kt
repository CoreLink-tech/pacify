package tech.corelink.pacify.data

/**
 * Offline catalog mirroring the web app's seeded content
 * (src/database/content-seed.ts, seedFirstSemesterContent).
 *
 * The web app has no public REST API: it reads a Turso database server-side
 * (src/services/learning.ts) behind Clerk + subscription auth. This Android
 * slice is therefore offline-first: it mirrors the real course/topic
 * structure and lecture material from the seed, and tracks topic progress
 * locally, until a real API contract exists. Nothing here invents backend
 * behaviour.
 */
data class Topic(
    val id: String,
    val courseId: String,
    val title: String,
    val slug: String,
    val order: Int,
    val description: String,
    val estimatedMinutes: Int
)

data class Course(
    val id: String,
    val code: String,
    val title: String,
    val creditUnits: Int,
    val description: String? = null,
    val topics: List<Topic>
) {
    val topicCount: Int get() = topics.size
}

object Catalog {
    // 100 Level, First Semester, Faculty of Science (seed: fac_science / level_100)
    val courses: List<Course> = listOf(
        Course(
            id = "crs_chm101",
            code = "CHM101",
            title = "General Chemistry I (General and Physical Chemistry)",
            creditUnits = 2,
            description = "General and Physical Chemistry",
            topics = listOf(
                Topic(
                    id = "top_chm101_gases",
                    courseId = "crs_chm101",
                    title = "Properties of Gases and Gas Laws",
                    slug = "properties-of-gases-and-gas-laws",
                    order = 1,
                    description = "Boyle, Charles, Avogadro and the Ideal Gas Law",
                    estimatedMinutes = 35
                )
            )
        ),
        Course(
            id = "crs_chm102",
            code = "CHM102",
            title = "General Chemistry Practical I",
            creditUnits = 1,
            description = "Chemistry practicals, first semester",
            topics = emptyList()
        ),
        Course(
            id = "crs_bio101",
            code = "BIO101",
            title = "General Biology I (Introduction to Animal and Plant Biology I)",
            creditUnits = 2,
            description = "Introduction to Animal and Plant Biology I",
            topics = listOf(
                Topic(
                    id = "top_bio101_cell",
                    courseId = "crs_bio101",
                    title = "Introduction to the Cell",
                    slug = "introduction-to-the-cell",
                    order = 1,
                    description = "Basic structural and functional unit of life",
                    estimatedMinutes = 25
                ),
                Topic(
                    id = "top_bio101_evolution",
                    courseId = "crs_bio101",
                    title = "Introduction to Evolution",
                    slug = "introduction-to-evolution",
                    order = 2,
                    description = "Natural selection and the diversity of life",
                    estimatedMinutes = 30
                )
            )
        ),
        Course(
            id = "crs_bio102",
            code = "BIO102",
            title = "General Biology Practical I",
            creditUnits = 1,
            description = "Biology practicals, first semester",
            topics = emptyList()
        ),
        Course(
            id = "crs_phy101",
            code = "PHY101",
            title = "General Physics I (Mechanics)",
            creditUnits = 2,
            description = "Mechanics",
            topics = listOf(
                Topic(
                    id = "top_phy101_force",
                    courseId = "crs_phy101",
                    title = "Force and Motion",
                    slug = "force-and-motion",
                    order = 1,
                    description = "Force, contact forces, Newton's laws, mass and weight",
                    estimatedMinutes = 30
                )
            )
        ),
        Course(
            id = "crs_phy103",
            code = "PHY103",
            title = "General Practical Physical I",
            creditUnits = 1,
            description = "Physics practicals, first semester",
            topics = emptyList()
        ),
        Course(
            id = "crs_mth101",
            code = "MTH101",
            title = "Elementary Mathematics I (Algebra and Trigonometry)",
            creditUnits = 2,
            description = "Algebra and Trigonometry",
            topics = listOf(
                Topic(
                    id = "top_mth101_sets",
                    courseId = "crs_mth101",
                    title = "Sets and Set Operations",
                    slug = "sets-and-set-operations",
                    order = 1,
                    description = "Definition of sets, types, and operations",
                    estimatedMinutes = 30
                ),
                Topic(
                    id = "top_mth101_algebra",
                    courseId = "crs_mth101",
                    title = "Basic Algebra and Linear Inequalities",
                    slug = "basic-algebra-and-linear-inequalities",
                    order = 2,
                    description = "Algebraic expressions, factorisation, linear inequalities",
                    estimatedMinutes = 30
                )
            )
        ),
        Course(
            id = "crs_mth102",
            code = "MTH102",
            title = "Elementary Mathematics II (Calculus)",
            creditUnits = 2,
            description = "Calculus",
            topics = emptyList()
        )
    )

    fun courseById(courseId: String): Course? = courses.firstOrNull { it.id == courseId }

    fun topicById(topicId: String): Topic? =
        courses.flatMap { it.topics }.firstOrNull { it.id == topicId }

    /** Sibling topics in course order, mirroring getTopicForStudent prev/next. */
    fun siblingsOf(topicId: String): List<Topic> {
        val topic = topicById(topicId) ?: return emptyList()
        val course = courseById(topic.courseId) ?: return emptyList()
        return course.topics.sortedBy { it.order }
    }

    fun prevTopic(topicId: String): Topic? {
        val siblings = siblingsOf(topicId)
        val idx = siblings.indexOfFirst { it.id == topicId }
        return if (idx > 0) siblings[idx - 1] else null
    }

    fun nextTopic(topicId: String): Topic? {
        val siblings = siblingsOf(topicId)
        val idx = siblings.indexOfFirst { it.id == topicId }
        return if (idx >= 0 && idx < siblings.size - 1) siblings[idx + 1] else null
    }

    /** Lecture material title, mirroring upsertMaterial titles in the seed. */
    fun materialTitleFor(topicId: String): String? = when (topicId) {
        "top_bio101_cell" -> "Lecture summary: The Cell"
        "top_bio101_evolution" -> "Lecture summary: Introduction to Evolution"
        "top_chm101_gases" -> "Lecture summary: Properties of Gases and Gas Laws"
        "top_phy101_force" -> "Lecture summary: Force and Motion"
        "top_mth101_sets" -> "Lecture summary: Sets and Set Operations"
        "top_mth101_algebra" -> "Lecture summary: Basic Algebra and Linear Inequalities"
        else -> null
    }
}

/** Course progress, mirroring getCourseWithTopics progress fields. */
data class CourseProgress(val total: Int, val completed: Int) {
    val percent: Int get() = if (total > 0) (completed * 100) / total else 0
    val isComplete: Boolean get() = total > 0 && completed >= total
}

fun progressFor(course: Course, completedTopicIds: Set<String>): CourseProgress {
    val total = course.topicCount
    val completed = course.topics.count { it.id in completedTopicIds }
    return CourseProgress(total = total, completed = completed)
}
