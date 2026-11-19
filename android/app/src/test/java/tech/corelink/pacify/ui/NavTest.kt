package tech.corelink.pacify.ui

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class NavTest {

    @Test
    fun routesParseCourseAndTopicIds() {
        assertEquals("crs_bio101", Routes.courseId(Routes.course("crs_bio101")))
        assertEquals("top_bio101_cell", Routes.topicId(Routes.topic("top_bio101_cell")))
        assertEquals(null, Routes.courseId(Routes.HOME))
        assertEquals(null, Routes.topicId(Routes.LIBRARY))
    }

    @Test
    fun navigateAndPopBack() {
        val nav = NavStack()
        assertEquals(Routes.HOME, nav.current)
        nav.navigate(Routes.LIBRARY)
        nav.navigate(Routes.course("crs_bio101"))
        assertEquals(Routes.course("crs_bio101"), nav.current)
        assertTrue(nav.popBack())
        assertEquals(Routes.LIBRARY, nav.current)
        assertTrue(nav.popBack())
        assertFalse(nav.popBack())
    }

    @Test
    fun popToHomeResetsToRoot() {
        val nav = NavStack()
        nav.navigate(Routes.LIBRARY)
        nav.navigate(Routes.course("crs_bio101"))
        nav.navigate(Routes.topic("top_bio101_cell"))
        nav.popToHome()
        assertEquals(Routes.HOME, nav.current)
        assertEquals(1, nav.stack.size)
    }
}
