package tech.corelink.pacify.data

import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow

/** In-memory SessionStore for unit tests and previews. No provider, no storage. */
class InMemorySessionStore : SessionStore {
    private val _authState = MutableStateFlow<AuthState>(AuthState.Loading)
    override val authState: StateFlow<AuthState> = _authState

    override val isConfigured: Boolean = true

    private var signInError: String? = null
    private var signUpError: String? = null
    private var signOutError: String? = null

    fun setState(state: AuthState) {
        _authState.value = state
    }

    fun signedInAs(userEmail: String, userId: String = "user_test", sessionId: String? = "sess_test") {
        _authState.value = AuthState.SignedIn(AuthUser(id = userId, email = userEmail), sessionId)
    }

    fun signedOut() {
        _authState.value = AuthState.SignedOut
    }

    fun programSignInError(message: String?) { signInError = message }
    fun programSignUpError(message: String?) { signUpError = message }
    fun programSignOutError(message: String?) { signOutError = message }

    override suspend fun startSignIn(): String? = signInError

    override suspend fun startSignUp(): String? = signUpError

    override suspend fun signOut(): String? {
        val error = signOutError
        if (error == null) _authState.value = AuthState.SignedOut
        return error
    }
}
