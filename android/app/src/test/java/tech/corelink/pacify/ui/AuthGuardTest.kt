package tech.corelink.pacify.ui

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class AuthGuardTest {

    @Test
    fun homeAndAuthRoutesArePublic() {
        assertTrue(AuthGuard.isPublic(Routes.HOME))
        assertTrue(AuthGuard.isPublic(Routes.SIGN_IN))
        assertTrue(AuthGuard.isPublic(Routes.SIGN_UP))
    }

    @Test
    fun libraryAndReaderRoutesRequireAuth() {
        assertFalse(AuthGuard.isPublic(Routes.LIBRARY))
        assertFalse(AuthGuard.isPublic(Routes.course("crs_bio101")))
        assertFalse(AuthGuard.isPublic(Routes.topic("top_bio101_cell")))
        assertFalse(AuthGuard.isPublic(Routes.ACCOUNT))
        assertFalse(AuthGuard.isPublic(Routes.ONBOARDING))
    }

    @Test
    fun requiresAuthIsTheInverseOfIsPublic() {
        for (route in listOf(Routes.HOME, Routes.SIGN_IN, Routes.LIBRARY, Routes.ACCOUNT)) {
            assertTrue(AuthGuard.requiresAuth(route) == !AuthGuard.isPublic(route))
        }
    }
}
