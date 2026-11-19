package tech.corelink.pacify.data

/**
 * Mappers from the mobile API models (MobileApi.kt) to the UI domain
 * models (Catalog.kt). The web app contract is the source of truth:
 * getStudentCourses returns courses without topics, getCourseWithTopics
 * returns topics with server completion, getTopicForStudent returns a
 * topic with material and prev/next.
 *
 * Server completion is merged with the local ProgressStore: a topic is
 * done when either side says so. The local store stays the immediate
 * source of truth for the UI; server completion is best-effort sync.
 */

fun ApiCourse.toDomain(topics: List<Topic> = emptyList()): Course = Course(
    id = id,
    code = code ?: "",
    title = title,
    creditUnits = creditUnits ?: 0,
    description = description,
    topics = topics
)

fun CourseTopic.toDomain(courseId: String = ""): Topic = Topic(
    id = id,
    courseId = courseId,
    title = title,
    slug = slug ?: "",
    order = order,
    description = description ?: "",
    estimatedMinutes = estimatedMinutes ?: 0
)

/** Completed when the server says so OR the local store already has it. */
fun CourseTopic.isDone(localCompleted: Set<String>): Boolean =
    isCompleted == true || id in localCompleted
