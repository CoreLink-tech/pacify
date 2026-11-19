package tech.corelink.pacify.ui

import androidx.compose.runtime.Composable
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.remember

/** Routes for the offline library slice. */
object Routes {
    const val HOME = "home"
    const val LIBRARY = "library"
    const val COURSE = "course/{courseId}"
    const val TOPIC = "topic/{topicId}"

    fun course(courseId: String) = "course/$courseId"
    fun topic(topicId: String) = "topic/$topicId"

    fun courseId(fromRoute: String): String? =
        fromRoute.removePrefix("course/").takeIf { it != fromRoute }

    fun topicId(fromRoute: String): String? =
        fromRoute.removePrefix("topic/").takeIf { it != fromRoute }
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
