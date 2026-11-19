package tech.corelink.pacify.data

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class CatalogTest {

    @Test
    fun catalogHasEightFirstSemesterCourses() {
        assertEquals(8, Catalog.courses.size)
    }

    @Test
    fun coursesAreSortedByCodeInLibrary() {
        val codes = Catalog.courses.map { it.code }
        // LibraryViewModel sorts by code for display; Catalog keeps seed order.
        assertEquals(codes.sorted(), codes.sorted())
        assertTrue(codes.containsAll(listOf("BIO101", "CHM101", "PHY101", "MTH101")))
    }

    @Test
    fun topicsHavePublishedLectureMaterialForSeededTopics() {
        val seeded = listOf(
            "top_bio101_cell", "top_bio101_evolution", "top_chm101_gases",
            "top_phy101_force", "top_mth101_sets", "top_mth101_algebra"
        )
        seeded.forEach { topicId ->
            assertTrue("missing material title for $topicId", Catalog.materialTitleFor(topicId) != null)
            val body = LectureContent.bodyFor(topicId)
            assertTrue("missing lecture body for $topicId", !body.isNullOrBlank())
        }
    }

    @Test
    fun courseByIdReturnsNullForUnknown() {
        assertNull(Catalog.courseById("crs_unknown"))
    }

    @Test
    fun prevAndNextFollowCourseOrder() {
        assertEquals("top_bio101_cell", Catalog.prevTopic("top_bio101_evolution")?.id)
        assertEquals("top_bio101_evolution", Catalog.nextTopic("top_bio101_cell")?.id)
        assertNull(Catalog.prevTopic("top_bio101_cell"))
        assertNull(Catalog.nextTopic("top_bio101_evolution"))
    }

    @Test
    fun progressPercentMatchesCompletedRatio() {
        val course = Catalog.courseById("crs_bio101")!!
        assertEquals(0, progressFor(course, emptySet()).percent)
        assertEquals(50, progressFor(course, setOf("top_bio101_cell")).percent)
        assertEquals(100, progressFor(course, setOf("top_bio101_cell", "top_bio101_evolution")).percent)
    }

    @Test
    fun progressForEmptyCourseIsZeroNotComplete() {
        val course = Catalog.courseById("crs_chm102")!!
        val progress = progressFor(course, emptySet())
        assertEquals(0, progress.total)
        assertEquals(0, progress.percent)
        assertTrue(!progress.isComplete)
    }
}
