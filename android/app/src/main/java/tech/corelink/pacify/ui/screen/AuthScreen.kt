package tech.corelink.pacify.ui.screen

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.compose.viewModel
import tech.corelink.pacify.data.AuthState
import tech.corelink.pacify.data.SessionStore
import tech.corelink.pacify.ui.viewmodel.AuthViewModel

/**
 * Auth gate screen. Mirrors the web /sign-in and /sign-up pages: both open
 * the same provider (Clerk) hosted flow. On success the nav host redirects
 * to the dashboard equivalent (Library); the web app routes sign-up to
 * /onboarding, which the nav host handles as the post-sign-up landing.
 */
@Composable
fun SignInScreen(
    sessionStore: SessionStore,
    onSignUpClick: () -> Unit,
    onAuthenticated: () -> Unit,
    modifier: Modifier = Modifier
) {
    val viewModel: AuthViewModel = viewModel(factory = AuthViewModel.factory(sessionStore))
    val state by viewModel.state.collectAsState()

    LaunchedEffect(state) {
        if (state is AuthState.SignedIn) onAuthenticated()
    }

    Column(
        modifier = modifier.fillMaxSize().padding(24.dp),
        verticalArrangement = Arrangement.Center,
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Text("Welcome back", style = MaterialTheme.typography.headlineMedium)
        Spacer(Modifier.height(8.dp))
        Text(
            "Sign in to PACIFY to continue your courses.",
            style = MaterialTheme.typography.bodyMedium,
            textAlign = TextAlign.Center
        )
        Spacer(Modifier.height(24.dp))
        when (val s = state) {
            is AuthState.Loading -> CircularProgressIndicator()
            is AuthState.SignedIn -> CircularProgressIndicator()
            is AuthState.SignedOut -> {
                Button(
                    onClick = { viewModel.signIn() },
                    modifier = Modifier.fillMaxWidth()
                ) { Text("Sign in") }
                Spacer(Modifier.height(12.dp))
                OutlinedButton(
                    onClick = onSignUpClick,
                    modifier = Modifier.fillMaxWidth()
                ) { Text("Create an account") }
            }
            is AuthState.Error -> {
                Text(s.message, color = MaterialTheme.colorScheme.error, textAlign = TextAlign.Center)
                Spacer(Modifier.height(16.dp))
                Button(
                    onClick = { viewModel.signIn() },
                    modifier = Modifier.fillMaxWidth()
                ) { Text("Try again") }
            }
        }
    }
}

/** Sign-up entry point. The provider opens the hosted sign-up flow directly. */
@Composable
fun SignUpScreen(
    sessionStore: SessionStore,
    onSignInClick: () -> Unit,
    onAuthenticated: () -> Unit,
    modifier: Modifier = Modifier
) {
    val viewModel: AuthViewModel = viewModel(factory = AuthViewModel.factory(sessionStore))
    val state by viewModel.state.collectAsState()

    LaunchedEffect(state) {
        if (state is AuthState.SignedIn) onAuthenticated()
    }

    Column(
        modifier = modifier.fillMaxSize().padding(24.dp),
        verticalArrangement = Arrangement.Center,
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Text("Create your account", style = MaterialTheme.typography.headlineMedium)
        Spacer(Modifier.height(8.dp))
        Text(
            "Join PACIFY to track your progress and pick up where you left off.",
            style = MaterialTheme.typography.bodyMedium,
            textAlign = TextAlign.Center
        )
        Spacer(Modifier.height(24.dp))
        when (val s = state) {
            is AuthState.Loading -> CircularProgressIndicator()
            is AuthState.SignedIn -> CircularProgressIndicator()
            is AuthState.SignedOut -> {
                Button(
                    onClick = { viewModel.signUp() },
                    modifier = Modifier.fillMaxWidth()
                ) { Text("Sign up") }
                Spacer(Modifier.height(12.dp))
                OutlinedButton(
                    onClick = onSignInClick,
                    modifier = Modifier.fillMaxWidth()
                ) { Text("I already have an account") }
            }
            is AuthState.Error -> {
                Text(s.message, color = MaterialTheme.colorScheme.error, textAlign = TextAlign.Center)
                Spacer(Modifier.height(16.dp))
                Button(
                    onClick = { viewModel.signUp() },
                    modifier = Modifier.fillMaxWidth()
                ) { Text("Try again") }
            }
        }
    }
}
