package tech.corelink.pacify.ui.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.launchIn
import kotlinx.coroutines.flow.onEach
import kotlinx.coroutines.launch
import tech.corelink.pacify.data.ApiException
import tech.corelink.pacify.data.Catalog
import tech.corelink.pacify.data.Course
import tech.corelink.pacify.data.CourseProgress
import tech.corelink.pacify.data.MobileApiClient
import tech.corelink.pacify.data.ProgressStoreDelegate
import tech.corelink.pacify.data.toDomain
import tech.corelink.pacify.data.progressFor

/**
 * Course library state. Mirrors the web /courses page.
 * Data source: the live mobile API (GET /api/mobile/courses) when a client
 * is provided; the seeded [Catalog] is the offline/guest fallback (same
 * content the web app seeds in src/database/content-seed.ts).
 *
 * Progress: the local [ProgressStoreDelegate] is the immediate source of
 * truth. Server completion comes back embedded on course detail and topic
 * reads (getCourseWithTopics / getTopicForStudent), but the library list
 * endpoint returns courses without per-topic completion, so the library
 * merges local completion ids on top of whatever the server returned.
 */
sealed interface LibraryUiState {
    data object Loading : LibraryUiState
    data class NotFound(val message: String = "Courses could not be loaded.") : LibraryUiState
    data class Ready(
        val rows: List<CourseRow>,
        val completedTopicCount: Int,
        val totalTopicCount: Int
    ) : LibraryUiState
}

data class CourseRow(
    val course: Course,
    val progress: CourseProgress,
    val completed: Int = progress.completed,
    val total: Int = progress.total
) {
    val percent: Int get() = progress.percent
}

class LibraryViewModel(
    private val store: ProgressStoreDelegate,
    private val api: MobileApiClient? = null
) : ViewModel() {

    private val _state = MutableStateFlow<LibraryUiState>(LibraryUiState.Loading)
    val state: StateFlow<LibraryUiState> = _state.asStateFlow()

    init {
        viewModelScope.launch { load() }

        // Recompute whenever local progress changes.
        store.completedTopicIds
            .onEach { refresh(it) }
            .launchIn(viewModelScope)
    }

    private var remote: List<Course>? = null

    private suspend fun load() {
        val client = api
        if (client != null) {
            try {
                remote = client.courses().map { it.toDomain() }
            } catch (_: ApiException) {
                remote = null // guest/offline: fall through to the seeded library
            } catch (_: Exception) {
                remote = null
            }
        }
        refresh(store.completedTopicIds.value)
    }

    private fun refresh(completedIds: Set<String>) {
        val courses = remote ?: if (api == null) Catalog.courses else {
            _state.value = LibraryUiState.NotFound("Could not load your courses. Check your connection and try again.")
            return
        }
        val rows = courses.sortedBy { it.code }.map { course ->
            val progress = progressFor(course, completedIds)
            CourseRow(course = course, progress = progress)
        }
        _state.value = LibraryUiState.Ready(
            rows = rows,
            completedTopicCount = rows.sumOf { it.progress.completed },
            totalTopicCount = rows.sumOf { it.progress.total }
        )
    }

    companion object {
        fun factory(store: ProgressStoreDelegate, api: MobileApiClient? = null): ViewModelProvider.Factory =
            object : ViewModelProvider.Factory {
                @Suppress("UNCHECKED_CAST")
                override fun <T : ViewModel> create(modelClass: Class<T>): T {
                    return LibraryViewModel(store, api) as T
                }
            }
    }
}
