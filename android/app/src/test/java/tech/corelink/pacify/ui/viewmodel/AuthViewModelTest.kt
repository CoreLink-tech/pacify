package tech.corelink.pacify.ui.viewmodel

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.StandardTestDispatcher
import kotlinx.coroutines.test.advanceUntilIdle
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.test.setMain
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import tech.corelink.pacify.data.AuthState
import tech.corelink.pacify.data.InMemorySessionStore

@OptIn(ExperimentalCoroutinesApi::class)
class AuthViewModelTest {

    @After
    fun tearDown() {
        Dispatchers.resetMain()
    }

    @Test
    fun stateStartsLoadingAndFollowsStore() = runTest {
        Dispatchers.setMain(StandardTestDispatcher(testScheduler))
        val store = InMemorySessionStore()
        val viewModel = AuthViewModel(store)
        assertTrue(viewModel.state.value is AuthState.Loading)

        store.signedInAs("ada@delsu.edu.ng", userId = "user_123")
        val signedIn = viewModel.state.value as AuthState.SignedIn
        assertEquals("user_123", signedIn.user.id)
        assertEquals("ada@delsu.edu.ng", signedIn.user.email)

        store.signedOut()
        assertTrue(viewModel.state.value is AuthState.SignedOut)
    }

    @Test
    fun signOutMovesSignedInUserToSignedOut() = runTest {
        val dispatcher = StandardTestDispatcher(testScheduler)
        Dispatchers.setMain(dispatcher)
        val store = InMemorySessionStore()
        val viewModel = AuthViewModel(store)
        store.signedInAs("ada@delsu.edu.ng")
        viewModel.signOut()
        dispatcher.scheduler.advanceUntilIdle()
        assertTrue(viewModel.state.value is AuthState.SignedOut)
    }

    @Test
    fun signInAndSignUpDelegateToStore() = runTest {
        val dispatcher = StandardTestDispatcher(testScheduler)
        Dispatchers.setMain(dispatcher)
        val store = InMemorySessionStore()
        val viewModel = AuthViewModel(store)
        // Delegation must not throw; provider errors are handled inside the store.
        viewModel.signIn()
        viewModel.signUp()
        dispatcher.scheduler.advanceUntilIdle()
        assertTrue(viewModel.state.value is AuthState.Loading)
    }
}
