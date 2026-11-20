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
import tech.corelink.pacify.ui.screen.WelcomeScreen
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Button
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import tech.corelink.pacify.data.friendlyError

/** What a signed-in user must finish before the app opens up. */
private sealed interface Gate {
    data object Loading : Gate
    data object Onboarding : Gate
    data object Subscription : Gate
    data object Ready : Gate
    data class Failed(val message: String) : Gate
}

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
    var gate by remember { mutableStateOf<Gate>(Gate.Loading) }
    var gateTick by remember { mutableStateOf(0) }

    // Signed-in users must have a profile and active semester access before
    // anything else opens. The server decides; the app never guesses.
    LaunchedEffect(isSignedIn, gateTick) {
        if (!isSignedIn) { gate = Gate.Loading; return@LaunchedEffect }
        if (api == null) { gate = Gate.Ready; return@LaunchedEffect }
        gate = Gate.Loading
        gate = try {
            val me = api.me()
            when {
                !me.user.onboardingCompleted -> Gate.Onboarding
                !me.entitled -> Gate.Subscription
                else -> Gate.Ready
            }
        } catch (e: Exception) {
            Gate.Failed(friendlyError(e))
        }
    }
    val open = isSignedIn && gate == Gate.Ready

    // Auth guard, mirroring src/middleware.ts: protected routes bounce
    // signed-out users to sign-in and land on the library once signed in
    // (web: signInFallbackRedirectUrl = /dashboard).
    LaunchedEffect(authState) {
        when {
            isSignedIn && (nav.current == Routes.SIGN_IN || nav.current == Routes.SIGN_UP) -> {
                nav.popToHome()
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
            if (open) NavigationBar {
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
                authState is AuthState.Loading -> Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                    CircularProgressIndicator()
                }
                !isSignedIn && current != Routes.SIGN_IN && current != Routes.SIGN_UP -> WelcomeScreen(
                    onGetStarted = { nav.navigate(Routes.SIGN_UP) },
                    onSignIn = { nav.navigate(Routes.SIGN_IN) }
                )
                isSignedIn && gate == Gate.Loading -> Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                    CircularProgressIndicator()
                }
                isSignedIn && gate is Gate.Failed -> Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                    androidx.compose.foundation.layout.Column(
                        horizontalAlignment = Alignment.CenterHorizontally,
                        modifier = Modifier.padding(24.dp)
                    ) {
                        Text((gate as Gate.Failed).message)
                        Button(onClick = { gateTick++ }, modifier = Modifier.padding(top = 12.dp)) { Text("Try again") }
                    }
                }
                isSignedIn && gate == Gate.Onboarding -> OnboardingScreen(api = api, onDone = { gateTick++ })
                isSignedIn && gate == Gate.Subscription && current != Routes.ACCOUNT -> SubscriptionScreen(
                    api = api,
                    onActivated = { gateTick++ }
                )
                current == Routes.SIGN_IN -> SignInScreen(
                    sessionStore = sessionStore,
                    onSignUpClick = { nav.navigate(Routes.SIGN_UP) },
                    onAuthenticated = { nav.popToHome() }
                )
                current == Routes.SIGN_UP -> SignUpScreen(
                    sessionStore = sessionStore,
                    onSignInClick = { nav.navigate(Routes.SIGN_IN) },
                    onAuthenticated = { nav.popToHome() }
                )
                practiceId != null -> PracticeScreen(api = api, topicId = practiceId, onBack = { nav.popBack() })
                current == Routes.ACCOUNT -> AccountScreen(api = api, sessionStore = sessionStore, onRedeem = { nav.navigate(Routes.SUBSCRIPTION) })
                current == Routes.EXAMS -> ExamsScreen(api = api)
                current == Routes.ONBOARDING -> OnboardingScreen(
                    api = api,
                    onDone = { gateTick++ }
                )
                current == Routes.SUBSCRIPTION -> SubscriptionScreen(
                    api = api,
                    onActivated = { gateTick++; nav.popToHome() }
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
