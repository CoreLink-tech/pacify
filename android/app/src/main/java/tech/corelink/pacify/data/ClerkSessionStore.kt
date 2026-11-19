package tech.corelink.pacify.data

import android.content.Context
import com.clerk.api.Clerk
import com.clerk.api.auth.HostedAuthMode
import com.clerk.api.network.model.error.firstMessage
import com.clerk.api.network.serialization.ClerkResult
import com.clerk.api.session.fetchToken
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

/**
 * Production [SessionStore] backed by the Clerk Android SDK, the same
 * provider the web app uses (@clerk/nextjs, src/middleware.ts).
 *
 * Contract notes (verified against the web server actions):
 * - The session JWT is short-lived and verified server-side by
 *   `getAuth()`/`clerkClient()` in src/lib/auth/get-current-user.ts. Tokens
 *   are never stored by us; the SDK holds the session and issues a fresh
 *   token on demand via [getToken].
 * - Sign-in lands on the dashboard, sign-up on onboarding (web
 *   signInFallbackRedirectUrl / signUpFallbackRedirectUrl). The nav host
 *   does the same redirect on a session change; the hosted browser flow is
 *   just the entry point.
 * - No credential is ever sent by hand: hosted auth happens in the
 *   browser/Custom Tab and the session returns over the clerk deep link.
 */
class ClerkSessionStore(
    context: Context,
    publishableKey: String
) : SessionStore {

    /** True once the SDK has a usable publishable key. */
    override val isConfigured: Boolean = publishableKey.isNotBlank()

    private val scope = CoroutineScope(Dispatchers.Main.immediate)

    private val _authState = MutableStateFlow<AuthState>(AuthState.Loading)
    override val authState: StateFlow<AuthState> = _authState.asStateFlow()

    init {
        if (isConfigured) {
            try {
                Clerk.initialize(context.applicationContext, publishableKey)
                observeSession()
            } catch (e: Exception) {
                _authState.value = AuthState.Error(
                    "Auth could not start: ${e.message ?: "unknown error"}"
                )
            }
        } else {
            _authState.value = AuthState.Error(
                "Auth is not configured: Clerk publishable key is missing. " +
                    "Set CLERK_PUBLISHABLE_KEY (the same pk_test_ key as the web app) and rebuild."
            )
        }
    }

    private fun observeSession() {
        scope.launch {
            Clerk.userFlow.collect { user ->
                if (user == null) {
                    _authState.update { AuthState.SignedOut }
                } else {
                    val email = user.emailAddresses?.firstOrNull()?.emailAddress
                    _authState.update {
                        AuthState.SignedIn(
                            user = AuthUser(
                                id = user.id,
                                firstName = user.firstName,
                                lastName = user.lastName,
                                email = email,
                                imageUrl = user.imageUrl
                            ),
                            sessionId = Clerk.session?.id
                        )
                    }
                }
            }
        }
        scope.launch {
            Clerk.sessionFlow.collect { session ->
                if (session == null) {
                    _authState.update { current ->
                        if (current is AuthState.SignedIn) current else AuthState.SignedOut
                    }
                }
            }
        }
    }

    override suspend fun startSignIn(): String? {
        if (!isConfigured) return "Auth is not configured yet."
        return try {
            withContext(Dispatchers.Main) { Clerk.auth.startHostedAuth(mode = HostedAuthMode.SIGN_IN) }
            null
        } catch (e: Exception) {
            "Sign-in could not start: ${e.message ?: "unknown error"}"
        }
    }

    override suspend fun startSignUp(): String? {
        if (!isConfigured) return "Auth is not configured yet."
        return try {
            withContext(Dispatchers.Main) { Clerk.auth.startHostedAuth(mode = HostedAuthMode.SIGN_UP) }
            null
        } catch (e: Exception) {
            "Sign-up could not start: ${e.message ?: "unknown error"}"
        }
    }

    override suspend fun getToken(): String? {
        val session = Clerk.session ?: return null
        return when (val result = session.fetchToken()) {
            is ClerkResult.Success -> result.value.jwt
            is ClerkResult.Failure -> null
        }
    }

    override suspend fun signOut(): String? {
        val session = Clerk.session ?: run {
            _authState.value = AuthState.SignedOut
            return null
        }
        return when (val result = Clerk.auth.signOut(sessionId = session.id)) {
            is ClerkResult.Success -> null
            is ClerkResult.Failure -> "Sign-out failed: ${result.error?.firstMessage() ?: "unknown error"}"
        }
    }
}
