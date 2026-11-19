package tech.corelink.pacify.data

/** Identity snapshot for the signed-in user, mapped from the auth provider. */
data class AuthUser(
    /** Provider user id, e.g. Clerk user id (matches web users.id). */
    val id: String,
    val firstName: String? = null,
    val lastName: String? = null,
    val email: String? = null,
    val imageUrl: String? = null
) {
    val displayName: String
        get() = listOfNotNull(firstName?.trim()?.takeIf { it.isNotEmpty() }, lastName?.trim()?.takeIf { it.isNotEmpty() })
            .joinToString(" ").ifEmpty { email ?: "Student" }
}

/**
 * Auth state for the app. Mirrors the web app: Clerk is the provider,
 * /dashboard requires sign-in, /onboarding is the post-sign-up landing.
 */
sealed interface AuthState {
    /** SDK still initializing / we do not know the session yet. */
    data object Loading : AuthState

    data class SignedIn(val user: AuthUser, val sessionId: String?) : AuthState

    /** Not signed in, no error. */
    data object SignedOut : AuthState

    /** Auth failed in a way the user should see, not just a blank gate. */
    data class Error(val message: String) : AuthState
}
