package tech.corelink.pacify.data

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody

/**
 * Real HTTP client for the mobile REST API (src/app/api/mobile/).
 * Auth: Authorization Bearer <Clerk session JWT> from [SessionStore.getToken].
 * Identity is never a client-supplied userId (same rule as the web app).
 */
class MobileApiClient(
    private val sessionStore: SessionStore,
    private val baseUrl: String = defaultBaseUrl(),
    private val http: OkHttpClient = OkHttpClient()
) {
    suspend fun me(): MeResponse = get("/api/mobile/me", ::parseMe)
    suspend fun onboardingOptions(): OnboardingOptions = get("/api/mobile/onboarding/options", ::parseOnboardingOptions)
    suspend fun completeOnboarding(body: JsonObject): ApiUser = post("/api/mobile/onboarding", body, ::parseOnboardingUser)
    suspend fun dashboard(): DashboardResponse = get("/api/mobile/dashboard", ::parseDashboard)
    suspend fun courses(): List<ApiCourse> = get("/api/mobile/courses", ::parseCourses)
    suspend fun courseDetail(id: String): CourseDetail = get("/api/mobile/courses/$id", ::parseCourseDetail)
    suspend fun topic(id: String): TopicDetail = get("/api/mobile/topics/$id", ::parseTopic)
    suspend fun completeTopic(id: String) = postJson("/api/mobile/topics/$id/complete", "{}")
    suspend fun practice(topicId: String): PracticeSet = get("/api/mobile/topics/$topicId/practice", ::parsePractice)
    suspend fun checkPractice(topicId: String, questionId: String, optionId: String): PracticeCheck {
        val body = """{"questionId":${jsonStr(questionId)},"optionId":${jsonStr(optionId)}}"""
        return post("/api/mobile/topics/$topicId/practice/check", body, ::parsePracticeCheck)
    }
    suspend fun submitPractice(topicId: String, answers: Map<String, String>, timeSpentSeconds: Int): PracticeResult {
        val body = JsonObject(mapOf(
            "answers" to JsonObject(answers.mapValues { JsonPrimitive(it.value) }),
            "timeSpentSeconds" to JsonPrimitive(timeSpentSeconds)
        ))
        return post("/api/mobile/topics/$topicId/practice/submit", body, ::parsePracticeResult)
    }
    suspend fun exams(): List<ApiExam> = get("/api/mobile/exams", ::parseExams)
    suspend fun startExam(examId: String): ExamStart = post("/api/mobile/exams/attempts", JsonObject(mapOf("examId" to JsonPrimitive(examId))), ::parseExamStart)
    suspend fun submitExam(attemptId: String, answers: Map<String, String>, auto: Boolean = false): AttemptResult {
        val ans = JsonObject(answers.mapValues { JsonPrimitive(it.value) })
        val body = JsonObject(mapOf("answers" to ans, "auto" to JsonPrimitive(auto)))
        return post("/api/mobile/exams/attempts/$attemptId/submit", body, ::parseExamResult)
    }
    suspend fun examHistory(): List<ExamHistoryItem> = get("/api/mobile/exams/history", ::parseExamHistory)
    suspend fun subscription(): SubscriptionState = get("/api/mobile/subscription", ::parseSubscription)
    suspend fun redeem(code: String): String {
        val body = JsonObject(mapOf("code" to JsonPrimitive(code)))
        val out = post("/api/mobile/subscription/redeem", body) { it }
        return out
    }

    private suspend fun <T> get(path: String, parse: (String) -> T): T {
        val token = sessionStore.getToken() ?: throw ApiException(401, "UNAUTHORIZED", "Sign in to continue.")
        val req = Request.Builder().url(baseUrl.trimEnd('/') + path).get()
            .header("Authorization", "Bearer $token").header("Accept", "application/json").build()
        return execute(req, parse)
    }

    private suspend fun <T> post(path: String, body: JsonObject, parse: (String) -> T): T {
        return postRaw(path, body.toString(), parse)
    }

    private suspend fun <T> postRaw(path: String, bodyJson: String, parse: (String) -> T): T {
        val token = sessionStore.getToken() ?: throw ApiException(401, "UNAUTHORIZED", "Sign in to continue.")
        val body = bodyJson.toRequestBody("application/json".toMediaType())
        val req = Request.Builder().url(baseUrl.trimEnd('/') + path).post(body)
            .header("Authorization", "Bearer $token").header("Accept", "application/json").build()
        return execute(req, parse)
    }

    private suspend fun postJson(path: String, bodyJson: String): String {
        val token = sessionStore.getToken() ?: throw ApiException(401, "UNAUTHORIZED", "Sign in to continue.")
        val body = bodyJson.toRequestBody("application/json".toMediaType())
        val req = Request.Builder().url(baseUrl.trimEnd('/') + path).post(body)
            .header("Authorization", "Bearer $token").header("Accept", "application/json").build()
        return execute(req) { it }
    }

    /** Blocking OkHttp call moved off the caller's thread; network failures become ApiException(0, "OFFLINE"). */
    private suspend fun <T> execute(req: Request, parse: (String) -> T): T = withContext(Dispatchers.IO) {
        try {
            http.newCall(req).execute().use { res ->
                val text = res.body?.string().orEmpty()
                if (!res.isSuccessful) {
                    throw ApiException(res.code, errorCode(text), errorMessage(text, res))
                }
                parse(text)
            }
        } catch (e: java.io.IOException) {
            throw ApiException(0, "OFFLINE", "No connection. Check your internet and try again.")
        }
    }

    private fun errorCode(body: String): String? = try {
        val o = ApiJson.parseToJsonElement(body) as? JsonObject ?: return null
        (o["error"] as? JsonPrimitive)?.takeUnless { it is JsonNull }?.content
    } catch (_: Exception) { null }

    private fun errorMessage(body: String, res: okhttp3.Response): String = try {
        val o = ApiJson.parseToJsonElement(body) as? JsonObject ?: return "Request failed (${res.code})."
        (o["message"] as? JsonPrimitive)?.takeUnless { it is JsonNull }?.content ?: "Request failed (${res.code})."
    } catch (_: Exception) { "Request failed (${res.code})." }

    companion object {
        fun defaultBaseUrl(): String {
            val fromBuild = try { Class.forName("tech.corelink.pacify.BuildConfig").getField("API_BASE_URL").get(null) as String } catch (_: Exception) { "" }
            val env = System.getenv("NEXT_PUBLIC_APP_URL") ?: ""
            val raw = fromBuild.ifBlank { env }.ifBlank { "https://pacify-jade.vercel.app" }
            return raw.trimEnd('/')
        }
    }
}
