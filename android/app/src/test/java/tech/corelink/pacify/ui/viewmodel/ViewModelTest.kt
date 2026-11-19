package tech.corelink.pacify.ui.viewmodel

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.test.setMain
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import tech.corelink.pacify.data.Catalog
import tech.corelink.pacify.data.InMemoryProgressStore

@OptIn(ExperimentalCoroutinesApi::class)
class ViewModelTest {
    private val dispatcher = UnconfinedTestDispatcher()

    @Before
    fun setUp() {
        Dispatchers.setMain(dispatcher)
    }

    @After
    fun tearDown() {
        Dispatchers.resetMain()
    }

    @Test
    fun libraryReturnsAllCoursesSortedByCode() = runTest(dispatcher) {
        val vm = LibraryViewModel(InMemoryProgressStore())
        val state = vm.state.first { it is LibraryUiState.Ready } as LibraryUiState.Ready
        assertEquals(Catalog.courses.size, state.rows.size)
        assertEquals(state.rows.map { it.course.code }.sorted(), state.rows.map { it.course.code })
        assertEquals(6, state.totalTopicCount)
        assertEquals(0, state.completedTopicCount)
    }

    @Test
    fun libraryReflectsCompletedTopics() = runTest(dispatcher) {
        val store = InMemoryProgressStore()
        store.setCompleted("top_bio101_cell", true)
        val vm = LibraryViewModel(store)
        val state = vm.state.first { it is LibraryUiState.Ready } as LibraryUiState.Ready
        assertEquals(1, state.completedTopicCount)
    }

    @Test
    fun courseNotFoundForUnknownId() = runTest(dispatcher) {
        val vm = CourseViewModel(InMemoryProgressStore(), "crs_unknown")
        val state = vm.state.first { it is CourseUiState.NotFound }
        assertTrue(state is CourseUiState.NotFound)
    }

    @Test
    fun topicMarksAccessedAndTogglesComplete() = runTest(dispatcher) {
        val store = InMemoryProgressStore()
        val vm = TopicViewModel(store, "top_bio101_cell")
        val ready = vm.state.first { it is TopicUiState.Ready } as TopicUiState.Ready
        assertEquals("BIO101", ready.courseCode)
        assertEquals("top_bio101_cell", store.lastAccessedTopicId.value)
        assertEquals(false, ready.isCompleted)

        vm.toggleComplete()
        assertTrue(store.isCompleted("top_bio101_cell"))

        vm.toggleComplete()
        assertEquals(false, store.isCompleted("top_bio101_cell"))
    }

    @Test
    fun topicNotFoundForUnknownId() = runTest(dispatcher) {
        val vm = TopicViewModel(InMemoryProgressStore(), "top_unknown")
        val state = vm.state.first { it is TopicUiState.NotFound }
        assertTrue(state is TopicUiState.NotFound)
    }
}
