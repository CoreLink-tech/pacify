package tech.corelink.pacify.ui.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import tech.corelink.pacify.data.Catalog
import tech.corelink.pacify.data.Course
import tech.corelink.pacify.data.CourseProgress
import tech.corelink.pacify.data.ProgressStoreDelegate
import tech.corelink.pacify.data.progressFor

data class CourseRow(
    val course: Course,
    val progress: CourseProgress
)

sealed interface LibraryUiState {
    data object Loading : LibraryUiState
    data class Ready(
        val rows: List<CourseRow>,
        val completedTopicCount: Int,
        val totalTopicCount: Int,
        val lastAccessedTopicId: String?
    ) : LibraryUiState
    data class NotFound(val message: String) : LibraryUiState
}

/**
 * Mirrors the web student's course list: getStudentCourses returns only
 * active courses ordered by code; courses without published topics have
 * no material yet (empty state, not an error).
 */
class LibraryViewModel(private val store: ProgressStoreDelegate) : ViewModel() {
    val state: StateFlow<LibraryUiState> = combine(
        store.completedTopicIds,
        store.lastAccessedTopicId
    ) { completed, lastAccessed ->
        val rows = Catalog.courses
            .sortedBy { it.code }
            .map { CourseRow(it, progressFor(it, completed)) }
        val total = rows.sumOf { it.progress.total }
        val done = rows.sumOf { it.progress.completed }
        if (rows.isEmpty()) {
            LibraryUiState.NotFound("No courses available yet.")
        } else {
            LibraryUiState.Ready(rows, done, total, lastAccessed)
        }
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), LibraryUiState.Loading)

    companion object {
        fun factory(store: ProgressStoreDelegate): ViewModelProvider.Factory =
            object : ViewModelProvider.Factory {
                @Suppress("UNCHECKED_CAST")
                override fun <T : ViewModel> create(modelClass: Class<T>): T =
                    LibraryViewModel(store) as T
            }
    }
}
