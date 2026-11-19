package tech.corelink.pacify.data

import kotlinx.coroutines.flow.StateFlow

/**
 * Backend/auth contract, matching the web app (Clerk):
 * identity always comes from the provider session, never from a
 * client-supplied id. Implementations: [ClerkSessionStore] (Android SDK)
 * and the in-memory fake used by unit tests and previews.
 */
interface SessionStore {
    /** Auth state, updated reactively as the provider session changes. */
    val authState: StateFlow<AuthState>

    /** True when the auth provider is configured and usable. */
    val isConfigured: Boolean

    /** Start the provider's hosted sign-in/sign-up flow. Returns an error message or null. */
    suspend fun startSignIn(): String? = null

    /** Start the provider's hosted sign-up flow. Returns an error message or null. */
    suspend fun startSignUp(): String? = null

    /** A short-lived JWT for the active session, for future backend calls. Null when signed out. */
    suspend fun getToken(): String? = null

    /** Sign the current session out. Returns an error message or null. */
    suspend fun signOut(): String? = null
}
