package tech.corelink.pacify.ui.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch
import tech.corelink.pacify.data.AuthState
import tech.corelink.pacify.data.SessionStore

/**
 * Drives the auth gate screens. Mirrors the web flows:
 * sign-in lands on the dashboard, sign-up lands on onboarding. The real
 * session/token work lives in the [SessionStore] implementation.
 */
class AuthViewModel(private val store: SessionStore) : ViewModel() {
    val state: StateFlow<AuthState> = store.authState

    fun signIn() {
        viewModelScope.launch { store.startSignIn() }
    }

    fun signUp() {
        viewModelScope.launch { store.startSignUp() }
    }

    fun signOut() {
        viewModelScope.launch { store.signOut() }
    }

    companion object {
        fun factory(store: SessionStore): ViewModelProvider.Factory =
            object : ViewModelProvider.Factory {
                @Suppress("UNCHECKED_CAST")
                override fun <T : ViewModel> create(modelClass: Class<T>): T =
                    AuthViewModel(store) as T
            }
    }
}
