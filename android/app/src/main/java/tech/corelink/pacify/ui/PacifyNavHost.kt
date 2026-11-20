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
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import tech.corelink.pacify.data.AuthState
import tech.corelink.pacify.data.MobileApiClient
import tech.corelink.pacify.data.ProgressStore
import tech.corelink.pacify.data.SessionStore
import tech.corelink.pacify.ui.screen.SignInScreen
import tech.corelink.pacify.ui.screen.SignUpScreen
import tech.corelink.pacify.ui.screen.CourseScreen
import tech.corelink.pacify.ui.screen.HomeScreen
import tech.corelink.pacify.ui.screen.LibraryScreen
import tech.corelink.pacify.ui.screen.TopicScreen
import tech.corelink.pacify.ui.screen.SubscriptionScreen
import tech.corelink.pacify.ui.screen.OnboardingScreen
import tech.corelink.pacify.ui.screen.ExamsScreen
import tech.corelink.pacify.ui.screen.PracticeScreen
import tech.corelink.pacify.ui.screen.AccountScreen
import androidx.activity.compose.BackHandler
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Assignment
import tech.corelink.pacify.ui.screen.DashboardScreen

/**
 * App shell: bottom tabs (Home, Library) over a simple back stack.
 * Home keeps the landing mirror; Library is the student course flow
 * (web: /courses -> /courses/[courseId] -> /topics/[topicId]).
 */
@Composable
fun PacifyNavHost(
    progressStore: ProgressStore,
    sessionStore: SessionStore,
    api: MobileApiClient? = null,
    nav: NavStack = rememberNavStack()
) {
    val authState by sessionStore.authState.collectAsState()
    val isSignedIn = authState is AuthState.SignedIn

    // Auth guard, mirroring src/middleware.ts: protected routes bounce
    // signed-out users to sign-in and land on the library once signed in
    // (web: signInFallbackRedirectUrl = /dashboard).
    LaunchedEffect(authState) {
        when {
            isSignedIn && (nav.current == Routes.SIGN_IN || nav.current == Routes.SIGN_UP) -> {
                nav.popToHome()
                nav.navigate(Routes.LIBRARY)
            }
            !isSignedIn && authState is AuthState.SignedOut && AuthGuard.requiresAuth(nav.current) -> {
                nav.popToHome()
                nav.navigate(Routes.SIGN_IN)
            }
        }
    }

    val current = nav.current
    val courseId = Routes.courseId(current)
    val topicId = Routes.topicId(current)
    val practiceId = Routes.practiceId(current)
    BackHandler(enabled = nav.stack.size > 1) { nav.popBack() }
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
                if (isSignedIn) NavigationBarItem(
                    selected = current == Routes.ACCOUNT,
                    onClick = { onTab(Routes.ACCOUNT) },
                    icon = { Icon(Icons.Filled.Person, contentDescription = "Account") },
                    label = { Text("Account") }
                )
                if (isSignedIn) NavigationBarItem(
                    selected = current == Routes.EXAMS,
                    onClick = { onTab(Routes.EXAMS) },
                    icon = { Icon(Icons.Filled.Assignment, contentDescription = "Exams") },
                    label = { Text("Exams") }
                )
            }
        }
    ) { padding ->
        Box(Modifier.padding(padding)) {
            when {
                current == Routes.SIGN_IN -> SignInScreen(
                    sessionStore = sessionStore,
                    onSignUpClick = { nav.navigate(Routes.SIGN_UP) },
                    onAuthenticated = { nav.popToHome(); nav.navigate(Routes.LIBRARY) }
                )
                current == Routes.SIGN_UP -> SignUpScreen(
                    sessionStore = sessionStore,
                    onSignInClick = { nav.navigate(Routes.SIGN_IN) },
                    onAuthenticated = { nav.popToHome(); nav.navigate(Routes.ONBOARDING) }
                )
                practiceId != null -> PracticeScreen(api = api, topicId = practiceId, onBack = { nav.popBack() })
                current == Routes.ACCOUNT -> AccountScreen(api = api, sessionStore = sessionStore, onRedeem = { nav.navigate(Routes.SUBSCRIPTION) })
                current == Routes.EXAMS -> ExamsScreen(api = api)
                current == Routes.ONBOARDING -> OnboardingScreen(
                    api = api,
                    onDone = { nav.popToHome(); nav.navigate(Routes.SUBSCRIPTION) }
                )
                current == Routes.SUBSCRIPTION -> SubscriptionScreen(
                    api = api,
                    onActivated = { nav.popToHome(); nav.navigate(Routes.LIBRARY) }
                )
                courseId != null -> CourseScreen(
                    courseId = courseId,
                    progressStore = progressStore,
                    api = api,
                    onBack = { nav.popBack() },
                    onTopicClick = { nav.navigate(Routes.topic(it)) }
                )
                topicId != null -> TopicScreen(
                    topicId = topicId,
                    progressStore = progressStore,
                    api = api,
                    onBack = { nav.popBack() },
                    onTopicClick = { nav.navigate(Routes.topic(it)) },
                    onPractice = { nav.navigate(Routes.practice(it)) }
                )
                current == Routes.LIBRARY -> LibraryScreen(
                    progressStore = progressStore,
                    api = api,
                    onCourseClick = { nav.navigate(Routes.course(it)) }
                )
                isSignedIn -> DashboardScreen(
                    api = api,
                    onOpenCourse = { nav.navigate(Routes.course(it)) },
                    onOpenTopic = { nav.navigate(Routes.topic(it)) },
                    onNeedSubscription = { nav.navigate(Routes.SUBSCRIPTION) },
                    onNeedOnboarding = { nav.navigate(Routes.ONBOARDING) }
                )
                else -> HomeScreen(onExploreClick = { onTab(Routes.LIBRARY) })
            }
        }
    }
}
