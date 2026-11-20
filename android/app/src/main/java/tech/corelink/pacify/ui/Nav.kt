package tech.corelink.pacify.ui

import androidx.compose.runtime.Composable
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.remember

/** Routes for the offline library slice plus auth gates. */
object Routes {
    const val HOME = "home"
    const val LIBRARY = "library"
    const val COURSE = "course/{courseId}"
    const val TOPIC = "topic/{topicId}"
    const val SIGN_IN = "sign-in"
    const val SIGN_UP = "sign-up"
    const val ONBOARDING = "onboarding"
    const val ACCOUNT = "account"
    const val SUBSCRIPTION = "subscription"
    const val EXAMS = "exams"
    const val PRACTICE = "practice/{topicId}"

    fun practice(topicId: String) = "practice/$topicId"
    fun practiceId(fromRoute: String): String? =
        fromRoute.removePrefix("practice/").takeIf { it != fromRoute }

    fun course(courseId: String) = "course/$courseId"
    fun topic(topicId: String) = "topic/$topicId"

    fun courseId(fromRoute: String): String? =
        fromRoute.removePrefix("course/").takeIf { it != fromRoute }

    fun topicId(fromRoute: String): String? =
        fromRoute.removePrefix("topic/").takeIf { it != fromRoute }
}

/**
 * Mirrors the web middleware (src/middleware.ts): every route is protected
 * except the landing page and the auth routes themselves. /dashboard and
 * /courses on web require a session; on Android that means the library and
 * course/topic reader. Home stays public so the app works offline/guest
 * like the web landing page.
 */
object AuthGuard {
    val PUBLIC_ROUTES: Set<String> = setOf(Routes.HOME, Routes.SIGN_IN, Routes.SIGN_UP)

    fun isPublic(route: String): Boolean = route in PUBLIC_ROUTES

    fun requiresAuth(route: String): Boolean = !isPublic(route)
}

/**
 * Minimal back-stack navigator (bottom-bar tabs: Home, Library).
 * Keeps navigation dependency-free until a real nav graph is needed.
 */
class NavStack(start: String = Routes.HOME) {
    private val _stack = mutableStateListOf(start)
    val stack: List<String> get() = _stack
    val current: String get() = _stack.last()

    fun navigate(route: String) {
        _stack.add(route)
    }

    fun popBack(): Boolean {
        if (_stack.size <= 1) return false
        _stack.removeAt(_stack.lastIndex)
        return true
    }

    fun popToHome() {
        while (_stack.size > 1) _stack.removeAt(_stack.lastIndex)
    }
}

@Composable
fun rememberNavStack(): NavStack = remember { NavStack() }
