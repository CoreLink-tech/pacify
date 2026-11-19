package tech.corelink.pacify.ui

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.MenuBook
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import tech.corelink.pacify.data.ProgressStore
import tech.corelink.pacify.ui.screen.CourseScreen
import tech.corelink.pacify.ui.screen.HomeScreen
import tech.corelink.pacify.ui.screen.LibraryScreen
import tech.corelink.pacify.ui.screen.TopicScreen

/**
 * App shell: bottom tabs (Home, Library) over a simple back stack.
 * Home keeps the landing mirror; Library is the student course flow
 * (web: /courses -> /courses/[courseId] -> /topics/[topicId]).
 */
@Composable
fun PacifyNavHost(
    progressStore: ProgressStore,
    nav: NavStack = rememberNavStack()
) {
    val current = nav.current
    val courseId = Routes.courseId(current)
    val topicId = Routes.topicId(current)
    val onTab = { route: String ->
        nav.popToHome()
        if (route != Routes.HOME) nav.navigate(route)
    }
    Scaffold(
        bottomBar = {
            NavigationBar {
                NavigationBarItem(
                    selected = current == Routes.HOME,
                    onClick = { onTab(Routes.HOME) },
                    icon = { Icon(Icons.Filled.Home, contentDescription = "Home") },
                    label = { Text("Home") }
                )
                NavigationBarItem(
                    selected = current == Routes.LIBRARY || courseId != null || topicId != null,
                    onClick = { onTab(Routes.LIBRARY) },
                    icon = { Icon(Icons.Filled.MenuBook, contentDescription = "Library") },
                    label = { Text("Library") }
                )
            }
        }
    ) { padding ->
        Box(Modifier.padding(padding)) {
            when {
                courseId != null -> CourseScreen(
                    courseId = courseId,
                    progressStore = progressStore,
                    onBack = { nav.popBack() },
                    onTopicClick = { nav.navigate(Routes.topic(it)) }
                )
                topicId != null -> TopicScreen(
                    topicId = topicId,
                    progressStore = progressStore,
                    onBack = { nav.popBack() },
                    onTopicClick = { nav.navigate(Routes.topic(it)) }
                )
                current == Routes.LIBRARY -> LibraryScreen(
                    progressStore = progressStore,
                    onCourseClick = { nav.navigate(Routes.course(it)) }
                )
                else -> HomeScreen(onExploreClick = { onTab(Routes.LIBRARY) })
            }
        }
    }
}
