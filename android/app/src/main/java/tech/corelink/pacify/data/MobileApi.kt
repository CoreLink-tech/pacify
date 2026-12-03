package tech.corelink.pacify.data

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive

/** Blank-configured lenient JSON for API responses (unknown fields ignored). */
val ApiJson = Json { ignoreUnknownKeys = true; isLenient = true }

/** Backend error envelope returned by src/app/api/mobile routes. */
class ApiException(val status: Int, val code: String?, override val message: String) :
    Exception(message)

private fun JsonElement.str(): String? = (this as? JsonPrimitive)?.contentOrNull
private fun JsonElement.num(): Int? = (this as? JsonPrimitive)?.intOrNull
private fun JsonElement.bool(): Boolean? = (this as? JsonPrimitive)?.booleanOrNull

@Serializable
data class ApiUser(
    val id: String = "",
    val email: String = "",
    val firstName: String? = null,
    val lastName: String? = null,
    val imageUrl: String? = null,
    val role: String? = null,
    val facultyId: String? = null,
    val departmentId: String? = null,
    val levelId: String? = null,
    val onboardingCompleted: Boolean = false,
    val isActive: Boolean = true
)

data class MeResponse(
    val user: ApiUser,
    val entitled: Boolean,
    val semester: SemesterInfo?,
    val subscription: SubscriptionInfo?
)

data class SemesterInfo(val id: String, val name: String? = null, val code: String? = null, val priceNaira: Int? = null)
data class SubscriptionInfo(val id: String, val status: String? = null, val activatedAt: String? = null)

/** Parses GET /api/mobile/me. */
fun parseMe(json: String): MeResponse {
    val o = ApiJson.parseToJsonElement(json).jsonObject
    val u = o["user"]?.jsonObject
    val user = ApiUser(
        id = u?.get("id")?.str() ?: "", email = u?.get("email")?.str() ?: "",
        firstName = u?.get("firstName")?.str(), lastName = u?.get("lastName")?.str(),
        imageUrl = u?.get("imageUrl")?.str(), role = u?.get("role")?.str(),
        facultyId = u?.get("facultyId")?.str(), departmentId = u?.get("departmentId")?.str(),
        levelId = u?.get("levelId")?.str(),
        onboardingCompleted = u?.get("onboardingCompleted")?.bool() ?: false,
        isActive = u?.get("isActive")?.bool() ?: true
    )
    fun semester(el: JsonElement?) = (el as? kotlinx.serialization.json.JsonObject)?.let {
        SemesterInfo(it["id"]?.str() ?: "", it["name"]?.str(), it["code"]?.str(), it["priceNaira"]?.num())
    }
    fun sub(el: JsonElement?) = (el as? kotlinx.serialization.json.JsonObject)?.let {
        SubscriptionInfo(it["id"]?.str() ?: "", it["status"]?.str(), it["activatedAt"]?.str())
    }
    return MeResponse(user, o["entitled"]?.bool() ?: false, semester(o["semester"]), sub(o["subscription"]))
}

/** Parses GET /api/mobile/onboarding (POST response {user}). */
fun parseOnboardingUser(json: String): ApiUser {
    val o = ApiJson.parseToJsonElement(json).jsonObject
    val u = (o["user"] ?: o).jsonObject
    return ApiUser(
        id = u["id"]?.str() ?: "", email = u["email"]?.str() ?: "",
        firstName = u["firstName"]?.str(), lastName = u["lastName"]?.str(), imageUrl = u["imageUrl"]?.str(),
        role = u["role"]?.str(), facultyId = u["facultyId"]?.str(), departmentId = u["departmentId"]?.str(),
        levelId = u["levelId"]?.str(), onboardingCompleted = u["onboardingCompleted"]?.bool() ?: false,
        isActive = u["isActive"]?.bool() ?: true
    )
}

@Serializable
data class OnboardingOption(val id: String = "", val name: String = "", val code: String? = null, val facultyId: String? = null)

data class OnboardingOptions(val faculties: List<OnboardingOption>, val departments: List<OnboardingOption>, val levels: List<OnboardingOption>)

fun parseOnboardingOptions(json: String): OnboardingOptions {
    val o = ApiJson.parseToJsonElement(json).jsonObject
    fun list(key: String) = o[key]?.jsonArray?.mapNotNull { el ->
        val ob = el as? kotlinx.serialization.json.JsonObject ?: return@mapNotNull null
        OnboardingOption(ob["id"]?.str() ?: "", ob["name"]?.str() ?: "", ob["code"]?.str(), ob["facultyId"]?.str())
    } ?: emptyList()
    return OnboardingOptions(list("faculties"), list("departments"), list("levels"))
}

data class DashboardCourse(val id: String, val code: String? = null, val title: String = "", val creditUnits: Int? = null)
data class RecentProgress(val topicId: String, val topicTitle: String? = null, val courseId: String? = null, val courseCode: String? = null, val isCompleted: Boolean = false, val lastAccessedAt: String? = null)
data class DashboardResponse(
    val faculty: String?, val department: String?, val level: String?,
    val entitled: Boolean, val courses: List<DashboardCourse>, val recent: List<RecentProgress>
)

fun parseDashboard(json: String): DashboardResponse {
    val o = ApiJson.parseToJsonElement(json).jsonObject
    val prof = o["profile"] as? kotlinx.serialization.json.JsonObject
    val courses = o["courses"]?.jsonArray?.mapNotNull { el ->
        val ob = el as? kotlinx.serialization.json.JsonObject ?: return@mapNotNull null
        DashboardCourse(ob["id"]?.str() ?: "", ob["code"]?.str(), ob["title"]?.str() ?: "", ob["creditUnits"]?.num())
    } ?: emptyList()
    val recent = o["recentProgress"]?.jsonArray?.mapNotNull { el ->
        val ob = el as? kotlinx.serialization.json.JsonObject ?: return@mapNotNull null
        RecentProgress(ob["topicId"]?.str() ?: "", ob["topicTitle"]?.str(), ob["courseId"]?.str(), ob["courseCode"]?.str(), ob["isCompleted"]?.bool() ?: false, ob["lastAccessedAt"]?.str())
    } ?: emptyList()
    return DashboardResponse(prof?.get("faculty")?.str(), prof?.get("department")?.str(), prof?.get("level")?.str(), o["entitled"]?.bool() ?: false, courses, recent)
}

data class ApiCourse(val id: String, val code: String? = null, val title: String = "", val description: String? = null, val creditUnits: Int? = null, val facultyName: String? = null, val departmentName: String? = null, val levelName: String? = null)

fun parseCourses(json: String): List<ApiCourse> {
    val o = ApiJson.parseToJsonElement(json).jsonObject
    return o["courses"]?.jsonArray?.mapNotNull { el ->
        val ob = el as? kotlinx.serialization.json.JsonObject ?: return@mapNotNull null
        ApiCourse(ob["id"]?.str() ?: "", ob["code"]?.str(), ob["title"]?.str() ?: "", ob["description"]?.str(), ob["creditUnits"]?.num(), ob["facultyName"]?.str(), ob["departmentName"]?.str(), ob["levelName"]?.str())
    } ?: emptyList()
}

data class CourseTopic(val id: String, val title: String = "", val slug: String? = null, val order: Int = 0, val description: String? = null, val status: String? = null, val estimatedMinutes: Int? = null, val isCompleted: Boolean? = null, val lastAccessedAt: String? = null)
data class CourseDetail(val course: ApiCourse, val topics: List<CourseTopic>, val total: Int = 0, val completed: Int = 0, val percent: Int = 0)

fun parseCourseDetail(json: String): CourseDetail {
    val o = ApiJson.parseToJsonElement(json).jsonObject
    fun courseOf(el: JsonElement?): ApiCourse {
        val ob = el as? kotlinx.serialization.json.JsonObject ?: return ApiCourse("")
        return ApiCourse(ob["id"]?.str() ?: "", ob["code"]?.str(), ob["title"]?.str() ?: "", ob["description"]?.str(), ob["creditUnits"]?.num(), ob["facultyName"]?.str(), ob["departmentName"]?.str(), ob["levelName"]?.str())
    }
    val topics = o["topics"]?.jsonArray?.mapNotNull { el ->
        val ob = el as? kotlinx.serialization.json.JsonObject ?: return@mapNotNull null
        CourseTopic(ob["id"]?.str() ?: "", ob["title"]?.str() ?: "", ob["slug"]?.str(), ob["order"]?.num() ?: 0, ob["description"]?.str(), ob["status"]?.str(), ob["estimatedMinutes"]?.num(), ob["isCompleted"]?.bool(), ob["lastAccessedAt"]?.str())
    } ?: emptyList()
    val prog = o["progress"] as? kotlinx.serialization.json.JsonObject
    return CourseDetail(courseOf(o["course"]), topics, prog?.get("total")?.num() ?: topics.size, prog?.get("completed")?.num() ?: topics.count { it.isCompleted == true }, prog?.get("percent")?.num() ?: 0)
}

data class TopicMaterial(val id: String, val title: String? = null, val content: String? = null, val contentFormat: String? = null, val version: Int? = null)
data class TopicDetail(val topic: CourseTopic, val material: TopicMaterial?, val isCompleted: Boolean, val prev: CourseTopic?, val next: CourseTopic?, val courseId: String? = null, val courseCode: String? = null, val courseTitle: String? = null)

fun parseTopic(json: String): TopicDetail {
    val o = ApiJson.parseToJsonElement(json).jsonObject
    fun topicOf(el: JsonElement?): CourseTopic? {
        val ob = el as? kotlinx.serialization.json.JsonObject ?: return null
        return CourseTopic(ob["id"]?.str() ?: "", ob["title"]?.str() ?: "", ob["slug"]?.str(), ob["order"]?.num() ?: 0, ob["description"]?.str(), ob["status"]?.str(), ob["estimatedMinutes"]?.num(), null, null)
    }
    val t = o["topic"] as? kotlinx.serialization.json.JsonObject
    val topic = CourseTopic(t?.get("id")?.str() ?: "", t?.get("title")?.str() ?: "", t?.get("slug")?.str(), t?.get("order")?.num() ?: 0, t?.get("description")?.str(), t?.get("status")?.str(), t?.get("estimatedMinutes")?.num())
    val m = o["material"] as? kotlinx.serialization.json.JsonObject
    val material = m?.let { TopicMaterial(it["id"]?.str() ?: "", it["title"]?.str(), it["content"]?.str(), it["contentFormat"]?.str(), it["version"]?.num()) }
    val prog = o["progress"] as? kotlinx.serialization.json.JsonObject
    return TopicDetail(topic, material, prog?.get("isCompleted")?.bool() ?: false, topicOf(o["prev"]), topicOf(o["next"]), t?.get("courseId")?.str(), t?.get("courseCode")?.str(), t?.get("courseTitle")?.str())
}

data class ApiExam(val id: String, val title: String = "", val status: String? = null, val durationMinutes: Int? = null, val timeLimitMinutes: Int? = null, val totalQuestions: Int? = null, val attemptsUsed: Int? = null, val inProgressAttemptId: String? = null)

fun parseExams(json: String): List<ApiExam> {
    val o = ApiJson.parseToJsonElement(json).jsonObject
    return o["exams"]?.jsonArray?.mapNotNull { el ->
        val ob = el as? kotlinx.serialization.json.JsonObject ?: return@mapNotNull null
        ApiExam(ob["id"]?.str() ?: "", ob["title"]?.str() ?: "", ob["status"]?.str(), ob["durationMinutes"]?.num(), ob["timeLimitMinutes"]?.num(), ob["totalQuestions"]?.num(), ob["attemptsUsed"]?.num(), ob["inProgressAttemptId"]?.str())
    } ?: emptyList()
}

data class ExamOption(val id: String, val text: String = "", val order: Int = 0)
data class ExamQuestion(val id: String, val text: String = "", val difficulty: String? = null, val order: Int = 0, val options: List<ExamOption> = emptyList())
data class ExamAttempt(val id: String, val startedAt: String? = null, val deadlineAt: String? = null, val totalQuestions: Int? = null)
data class ExamStart(val attempt: ExamAttempt, val questions: List<ExamQuestion>)

fun parseExamStart(json: String): ExamStart {
    val o = ApiJson.parseToJsonElement(json).jsonObject
    val a = o["attempt"] as? kotlinx.serialization.json.JsonObject
    val attempt = ExamAttempt(a?.get("id")?.str() ?: "", a?.get("startedAt")?.str(), a?.get("deadlineAt")?.str(), a?.get("totalQuestions")?.num())
    val questions = o["questions"]?.jsonArray?.mapNotNull { el ->
        val ob = el as? kotlinx.serialization.json.JsonObject ?: return@mapNotNull null
        val opts = ob["options"]?.jsonArray?.mapNotNull { oe ->
            val oo = oe as? kotlinx.serialization.json.JsonObject ?: return@mapNotNull null
            ExamOption(oo["id"]?.str() ?: "", oo["optionText"]?.str() ?: "", oo["order"]?.num() ?: 0)
        } ?: emptyList()
        ExamQuestion(ob["id"]?.str() ?: "", ob["questionText"]?.str() ?: "", ob["difficulty"]?.str(), ob["order"]?.num() ?: 0, opts)
    } ?: emptyList()
    return ExamStart(attempt, questions)
}

data class AttemptResult(val attemptId: String? = null, val status: String? = null, val percentage: Double? = null, val correctCount: Int? = null, val totalQuestions: Int? = null, val score: Any? = null, val passingScore: Double? = null, val passed: Boolean? = null)
data class ExamHistoryItem(val attemptId: String? = null, val examId: String? = null, val examTitle: String? = null, val status: String? = null, val percentage: Double? = null, val correctCount: Int? = null, val totalQuestions: Int? = null, val submittedAt: String? = null)

/**
 * Server shape: { result: { attempt: { id, status, percentage, correctCount, totalQuestions, score },
 *                          exam: { passingScore, ... } } }
 * Older flat shape { result: { attemptId, status, ... } } is still accepted.
 */
fun parseExamResult(json: String): AttemptResult {
    val root = ApiJson.parseToJsonElement(json).jsonObject
    val r = (root["result"] as? kotlinx.serialization.json.JsonObject) ?: root
    val attemptObj = (r["attempt"] as? kotlinx.serialization.json.JsonObject) ?: r
    val examObj = r["exam"] as? kotlinx.serialization.json.JsonObject
    fun dbl(el: JsonElement?): Double? = (el as? JsonPrimitive)?.contentOrNull?.toDoubleOrNull()
    val pct = dbl(attemptObj["percentage"])
    val scoreEl = attemptObj["score"]
    val score: Any? = when (scoreEl) {
        null, JsonNull -> null
        is JsonPrimitive -> scoreEl.contentOrNull?.toDoubleOrNull() ?: scoreEl.contentOrNull
        else -> null
    }
    val passing = dbl(examObj?.get("passingScore"))
    val passed = if (pct != null && passing != null) pct >= passing else null
    return AttemptResult(
        attemptObj["attemptId"]?.str() ?: attemptObj["id"]?.str(),
        attemptObj["status"]?.str(), pct,
        attemptObj["correctCount"]?.num(), attemptObj["totalQuestions"]?.num(),
        score, passing, passed
    )
}

fun parseExamHistory(json: String): List<ExamHistoryItem> {
    val o = ApiJson.parseToJsonElement(json).jsonObject
    return o["history"]?.jsonArray?.mapNotNull { el ->
        val ob = el as? kotlinx.serialization.json.JsonObject ?: return@mapNotNull null
        ExamHistoryItem(ob["attemptId"]?.str() ?: ob["id"]?.str(), ob["examId"]?.str() ?: ob["examinationId"]?.str(), ob["examTitle"]?.str(), ob["status"]?.str(), (ob["percentage"] as? JsonPrimitive)?.contentOrNull?.toDoubleOrNull(), ob["correctCount"]?.num(), ob["totalQuestions"]?.num(), ob["submittedAt"]?.str())
    } ?: emptyList()
}

data class SubscriptionState(val entitled: Boolean, val semester: SemesterInfo?, val subscription: SubscriptionInfo?)

fun parseSubscription(json: String): SubscriptionState {
    val o = ApiJson.parseToJsonElement(json).jsonObject
    fun sem(el: JsonElement?) = (el as? kotlinx.serialization.json.JsonObject)?.let { SemesterInfo(it["id"]?.str() ?: "", it["name"]?.str(), it["code"]?.str(), it["priceNaira"]?.num()) }
    fun sub(el: JsonElement?) = (el as? kotlinx.serialization.json.JsonObject)?.let { SubscriptionInfo(it["id"]?.str() ?: "", it["status"]?.str(), it["activatedAt"]?.str()) }
    return SubscriptionState(o["entitled"]?.bool() ?: false, sem(o["semester"]), sub(o["subscription"]))
}

data class PracticeQuestion(val id: String, val text: String = "", val difficulty: String? = null, val options: List<ExamOption> = emptyList())
data class PracticeSet(val topicId: String, val topicTitle: String, val questions: List<PracticeQuestion>)

fun parsePractice(json: String): PracticeSet {
    val o = ApiJson.parseToJsonElement(json).jsonObject
    val t = o["topic"] as? kotlinx.serialization.json.JsonObject
    val questions = o["questions"]?.jsonArray?.mapNotNull { el ->
        val ob = el as? kotlinx.serialization.json.JsonObject ?: return@mapNotNull null
        val opts = ob["options"]?.jsonArray?.mapNotNull { oe ->
            val oo = oe as? kotlinx.serialization.json.JsonObject ?: return@mapNotNull null
            ExamOption(oo["id"]?.str() ?: "", oo["optionText"]?.str() ?: "", oo["order"]?.num() ?: 0)
        } ?: emptyList()
        PracticeQuestion(ob["id"]?.str() ?: "", ob["questionText"]?.str() ?: "", ob["difficulty"]?.str(), opts)
    } ?: emptyList()
    return PracticeSet(t?.get("id")?.str() ?: "", t?.get("title")?.str() ?: "", questions)
}

/** Maps API errors to short text a student can act on. */
fun friendlyError(e: Throwable): String = when {
    e is ApiException && e.status == 0 -> "No connection. Check your internet and try again."
    e is ApiException && e.status == 401 -> "Your session expired. Please sign in again."
    e is ApiException && e.code == "SUBSCRIPTION_REQUIRED" -> "Activate your semester access to continue."
    e is ApiException && e.code == "ACCOUNT_DISABLED" -> "This account has been disabled. Contact support."
    e is ApiException && e.code == "ONBOARDING_REQUIRED" -> "Finish setting up your profile first."
    e is ApiException && e.code == "EXAM_NOT_AVAILABLE" -> "This exam is not available."
    e is ApiException && e.code == "EXAM_NOT_YET_OPEN" -> "This exam has not opened yet."
    e is ApiException && e.code == "EXAM_CLOSED" -> "This exam is closed."
    e is ApiException && e.code == "MAX_ATTEMPTS" -> "You have used all attempts for this exam."
    e is ApiException && e.code == "ALREADY_SUBMITTED" -> "This attempt was already submitted."
    e is ApiException && e.code == "RATE_LIMITED" -> "Too many tries. Wait a few minutes."
    e is ApiException -> e.message
    else -> "Something went wrong. Please try again."
}

data class ReviewOption(val id: String, val text: String, val isCorrect: Boolean)
data class ReviewItem(val questionText: String, val explanation: String?, val selectedOptionId: String?, val isCorrect: Boolean?, val options: List<ReviewOption>)
data class PracticeCheck(val isCorrect: Boolean, val correctOptionId: String, val explanation: String?)
fun parsePracticeCheck(json: String): PracticeCheck {
    val ob = org.json.JSONObject(json)
    return PracticeCheck(
        ob.optBoolean("isCorrect", false),
        ob.optString("correctOptionId", ""),
        if (ob.isNull("explanation")) null else ob.optString("explanation")
    )
}
data class PracticeResult(val totalQuestions: Int, val correctCount: Int, val percentage: Double, val review: List<ReviewItem>)

/** Parses POST .../practice/submit: { result: { totals..., details: [...] } }. */
fun parsePracticeResult(json: String): PracticeResult {
    val root = ApiJson.parseToJsonElement(json).jsonObject
    val r = (root["result"] as? kotlinx.serialization.json.JsonObject) ?: root
    val review = r["details"]?.jsonArray?.mapNotNull { el ->
        val ob = el as? kotlinx.serialization.json.JsonObject ?: return@mapNotNull null
        val opts = ob["options"]?.jsonArray?.mapNotNull { oe ->
            val oo = oe as? kotlinx.serialization.json.JsonObject ?: return@mapNotNull null
            ReviewOption(oo["id"]?.str() ?: "", oo["optionText"]?.str() ?: "", oo["isCorrect"]?.bool() ?: false)
        } ?: emptyList()
        ReviewItem(ob["questionText"]?.str() ?: "", ob["explanation"]?.str(), ob["selectedOptionId"]?.str(), ob["isCorrect"]?.bool(), opts)
    } ?: emptyList()
    return PracticeResult(
        r["totalQuestions"]?.num() ?: review.size,
        r["correctCount"]?.num() ?: 0,
        (r["percentage"] as? JsonPrimitive)?.contentOrNull?.toDoubleOrNull() ?: 0.0,
        review
    )
}
