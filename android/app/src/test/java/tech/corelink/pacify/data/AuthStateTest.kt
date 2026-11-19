package tech.corelink.pacify.data

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class AuthStateTest {

    @Test
    fun displayNameFallsBackToEmailThenStudent() {
        assertEquals("Ada Lovelace", AuthUser(id = "u1", firstName = "Ada", lastName = "Lovelace", email = "a@x").displayName)
        assertEquals("a@x", AuthUser(id = "u1", email = "a@x").displayName)
        assertEquals("Student", AuthUser(id = "u1").displayName)
    }

    @Test
    fun displayNameTrimsBlankParts() {
        assertEquals("Ada", AuthUser(id = "u1", firstName = " Ada ", lastName = "  ", email = "a@x").displayName)
    }

    @Test
    fun signedInCarriesUserAndSession() {
        val state = AuthState.SignedIn(AuthUser(id = "user_1", email = "a@x"), sessionId = "sess_1")
        assertEquals("user_1", state.user.id)
        assertEquals("sess_1", state.sessionId)
    }
}
